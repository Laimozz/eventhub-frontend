import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { getPublicEvents, getCategories } from '../api/event-api'
import { searchEventsByAi } from '../../recommendation/api/recommendation-api'
import { utcDate } from '../booking-display'
import type { PublicEventSummaryResponse, CategoryResponse } from '../types/event'
import { EventCard } from '../components/EventCard'
import { CustomerHeader } from '../components/CustomerHeader'
import { VIETNAM_CITIES } from '../../../constants/cities'
import styles from './ExplorePage.module.css'

type Filters = { city: string; categoryId: number | 'all'; timeFilter: string; fromDate: string; toDate: string }
const pageSize = 12
// Có từ khóa thì tìm bằng AI: lấy tối đa chừng này sự kiện rồi lọc / phân trang ngay trên trình duyệt
const AI_SEARCH_LIMIT = 60
type SortMode = 'relevant' | 'newest' | 'oldest'

function readFilters(params: URLSearchParams): Filters {
  const category = Number(params.get('categoryId'))
  return {
    city: params.get('city') || 'all',
    categoryId: Number.isSafeInteger(category) && category > 0 ? category : 'all',
    timeFilter: ['today', 'this_week', 'this_month', 'custom'].includes(params.get('time') || '') ? params.get('time')! : 'all',
    fromDate: params.get('fromDate') || '',
    toDate: params.get('toDate') || '',
  }
}

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryKey = searchParams.toString()
  const applied = readFilters(searchParams)
  const requestedPage = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0
  const [events, setEvents] = useState<PublicEventSummaryResponse[]>([])
  // Mã phiên tìm kiếm AI (rỗng khi không tìm bằng AI): gửi kèm khi bấm card để cộng điểm thưởng
  const [searchSessionId, setSearchSessionId] = useState('')
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [draft, setDraft] = useState(() => ({ ...applied, queryKey }))
  // URL changes (including Back/Forward) replace the filter draft without copying state in an effect.
  const filters = draft.queryKey === queryKey ? draft : { ...applied, queryKey }
  const { city, categoryId, timeFilter, fromDate, toDate } = filters
  function changeFilters(patch: Partial<Filters>) { setDraft({ ...filters, ...patch }) }
  const setCity = (value: string) => changeFilters({ city: value })
  const setCategoryId = (value: number | 'all') => changeFilters({ categoryId: value })
  const setTimeFilter = (value: string) => changeFilters({ timeFilter: value })
  const searchString = searchParams.get('search') || undefined
  const sortParam = searchParams.get('sort')
  // Đang tìm theo từ khóa thì mặc định xếp theo độ liên quan (thứ tự AI trả về)
  const defaultSort: SortMode = searchString ? 'relevant' : 'newest'
  const sort: SortMode =
    sortParam === 'oldest' || sortParam === 'newest' || (sortParam === 'relevant' && searchString)
      ? sortParam
      : defaultSort

  const handleSortChange = (newSort: string) => {
    const next = new URLSearchParams(searchParams)
    if (newSort === defaultSort) {
      next.delete('sort')
    } else {
      next.set('sort', newSort)
    }
    next.delete('page')
    setSearchParams(next)
  }

  // Client-side sort fallback to guarantee immediate re-ordering
  const sortedEvents = useMemo(() => {
    if (!events.length || sort === 'relevant') return events
    return [...events].sort((a, b) => {
      const timeA = new Date(a.startTime).getTime()
      const timeB = new Date(b.startTime).getTime()
      if (sort === 'oldest') {
        return timeA - timeB || a.id - b.id
      }
      return timeB - timeA || b.id - a.id
    })
  }, [events, sort])

  // On mount, load categories
  useEffect(() => {
    getCategories().then(setCategories).catch(console.error)
  }, [])

  // Derived dates based on timeFilter (UTC)
  const effectiveDates = useMemo(() => {
    const toLocalIso = (date: Date) => date.toISOString().replace('Z', '')

    if (applied.timeFilter === 'custom') {
      const from = new Date(`${applied.fromDate}T00:00:00+07:00`)
      const to = new Date(`${applied.toDate}T23:59:59.999+07:00`)
      return {
        from: Number.isNaN(from.getTime()) ? undefined : toLocalIso(from),
        to: Number.isNaN(to.getTime()) ? undefined : toLocalIso(to),
      }
    }
    
    if (applied.timeFilter === 'all') return { from: undefined, to: undefined }

    const now = new Date()
    if (applied.timeFilter === 'today') {
      const start = new Date(now.setHours(0, 0, 0, 0))
      const end = new Date(now.setHours(23, 59, 59, 999))
      return { from: toLocalIso(start), to: toLocalIso(end) }
    }
    if (applied.timeFilter === 'this_week') {
      const first = now.getDate() - now.getDay() // Sunday
      const start = new Date(now.setDate(first))
      start.setHours(0,0,0,0)
      const end = new Date(start)
      end.setDate(start.getDate() + 6)
      end.setHours(23,59,59,999)
      return { from: toLocalIso(start), to: toLocalIso(end) }
    }
    if (applied.timeFilter === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1)
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
      return { from: toLocalIso(start), to: toLocalIso(end) }
    }
    return { from: undefined, to: undefined }
  }, [applied.timeFilter, applied.fromDate, applied.toDate])

  // Tên thể loại đang lọc (kết quả AI chỉ có tên thể loại, không có id)
  const filterCategoryName =
    applied.categoryId === 'all' ? undefined : categories.find(c => c.id === applied.categoryId)?.name

  // Fetch events when filters change
  useEffect(() => {
    // Chờ danh sách thể loại để lọc kết quả AI theo tên thể loại
    if (searchString && applied.categoryId !== 'all' && !filterCategoryName) return
    const controller = new AbortController()
    // Tìm bằng AI rồi áp bộ lọc thể loại / thành phố / ngày và phân trang trên trình duyệt.
    // Trả về null nếu AI server lỗi để quay về tìm kiếm của backend.
    async function searchWithAi(text: string, signal: AbortSignal) {
      let list: PublicEventSummaryResponse[]
      let sessionId: string
      try {
        const ai = await searchEventsByAi(text, AI_SEARCH_LIMIT, signal)
        list = ai.events
        sessionId = ai.sessionId
      } catch (err) {
        if (signal.aborted) throw err
        return null
      }
      const from = effectiveDates.from ? utcDate(effectiveDates.from).getTime() : null
      const to = effectiveDates.to ? utcDate(effectiveDates.to).getTime() : null
      list = list.filter(event => {
        const start = utcDate(event.startTime).getTime()
        if (applied.categoryId !== 'all' && event.categoryName !== filterCategoryName) return false
        if (applied.city !== 'all' && event.city !== applied.city) return false
        if (from !== null && start < from) return false
        if (to !== null && start > to) return false
        return true
      })
      if (sort !== 'relevant') {
        list = [...list].sort((a, b) => {
          const diff = utcDate(a.startTime).getTime() - utcDate(b.startTime).getTime()
          return sort === 'oldest' ? diff || a.id - b.id : -diff || b.id - a.id
        })
      }
      const totalPages = Math.ceil(list.length / pageSize)
      return {
        content: list.slice(page * pageSize, (page + 1) * pageSize),
        totalElements: list.length,
        totalPages,
        sessionId,
      }
    }

    async function fetchEvents() {
      setLoading(true)
      setError('')
      try {
        const aiResponse = searchString ? await searchWithAi(searchString, controller.signal) : null
        const response = aiResponse ?? await getPublicEvents({
          page,
          size: pageSize,
          categoryId: applied.categoryId === 'all' ? undefined : applied.categoryId,
          city: applied.city === 'all' ? undefined : applied.city,
          fromDate: effectiveDates.from,
          toDate: effectiveDates.to,
          search: searchString,
          sort: sort === 'relevant' ? 'newest' : sort
        }, controller.signal)
        if (controller.signal.aborted) return
        const lastPage = Math.max(0, response.totalPages - 1)
        if (page > lastPage) {
          setSearchParams(previous => {
            const next = new URLSearchParams(previous)
            if (lastPage) next.set('page', String(lastPage))
            else next.delete('page')
            return next
          }, { replace: true })
          return
        }
        setEvents(response.content)
        setSearchSessionId(aiResponse?.sessionId ?? '')
        setTotalElements(response.totalElements)
        setTotalPages(response.totalPages)
      } catch {
        if (!controller.signal.aborted) setError('Không thể tải danh sách sự kiện. Vui lòng thử lại.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void fetchEvents()
    return () => controller.abort()
  }, [applied.categoryId, applied.city, effectiveDates, searchString, page, revision, sort, setSearchParams, filterCategoryName])

  // Sync to URL when applying filters
  const applyFilters = () => {
    const params = new URLSearchParams()
    if (city !== 'all') params.set('city', city)
    if (categoryId !== 'all') params.set('categoryId', categoryId.toString())
    if (timeFilter !== 'all') params.set('time', timeFilter)
    if (timeFilter === 'custom') {
      if (fromDate) params.set('fromDate', fromDate)
      if (toDate) params.set('toDate', toDate)
    }
    if (searchString) {
      params.set('search', searchString)
    }
    if (sort === 'oldest') {
      params.set('sort', 'oldest')
    }
    setSearchParams(params)
  }

  const resetFilters = () => {
    const params = new URLSearchParams()
    if (searchString) params.set('search', searchString)
    setDraft({ city: 'all', categoryId: 'all', timeFilter: 'all', fromDate: '', toDate: '', queryKey: params.toString() })
    setSearchParams(params)
  }

  function removeFilter(key: string) {
    const next = new URLSearchParams(searchParams)
    next.delete(key)
    next.delete('page')
    setSearchParams(next)
  }

  function changePage(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalPages || loading) return
    const next = new URLSearchParams(searchParams)
    if (nextPage) next.set('page', String(nextPage))
    else next.delete('page')
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const categoryName = applied.categoryId !== 'all' ? categories.find(c => c.id === applied.categoryId)?.name : null

  return (
    <div className={styles.page}>
      <CustomerHeader />
      
      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.layout}>
            {/* Sidebar Bộ Lọc */}
            <aside className={styles.sidebar}>
              <div className={styles.filterCard}>
                <div className={styles.filterHeader}>
                  <div className={styles.filterTitleGroup}>
                    <span className="material-symbols-outlined text-primary">tune</span>
                    <h3>Bộ lọc</h3>
                  </div>
                  <button className={styles.resetBtn} onClick={resetFilters}>
                    <span className="material-symbols-outlined">restart_alt</span>
                    Đặt lại
                  </button>
                </div>
                
                {/* Thời gian */}
                <div className={styles.filterSection}>
                  <span className={styles.sectionLabel}>
                    <span className="material-symbols-outlined">calendar_month</span>
                    Thời gian
                  </span>
                  <div className={styles.timeGrid}>
                    <label className={styles.timeOption}>
                      <input type="radio" name="time" checked={timeFilter === 'all'} onChange={() => setTimeFilter('all')} />
                      <span className={styles.timeLabel}>Tất cả</span>
                    </label>
                    <label className={styles.timeOption}>
                      <input type="radio" name="time" checked={timeFilter === 'today'} onChange={() => setTimeFilter('today')} />
                      <span className={styles.timeLabel}>Hôm nay</span>
                    </label>
                    <label className={styles.timeOption}>
                      <input type="radio" name="time" checked={timeFilter === 'this_week'} onChange={() => setTimeFilter('this_week')} />
                      <span className={styles.timeLabel}>Tuần này</span>
                    </label>
                    <label className={styles.timeOption}>
                      <input type="radio" name="time" checked={timeFilter === 'this_month'} onChange={() => setTimeFilter('this_month')} />
                      <span className={styles.timeLabel}>Tháng này</span>
                    </label>
                  </div>
                  <div className={styles.dateRange}>
                    <span className={styles.dateRangeText}>Hoặc chọn khoảng ngày cụ thể:</span>
                    <div className={styles.dateInputs}>
                      <div>
                        <label>Từ ngày</label>
                        <input type="date" value={fromDate} onChange={e => changeFilters({ fromDate: e.target.value, timeFilter: 'custom' })} />
                      </div>
                      <div>
                        <label>Đến ngày</label>
                        <input type="date" value={toDate} onChange={e => changeFilters({ toDate: e.target.value, timeFilter: 'custom' })} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.divider}></div>

                {/* Thể loại */}
                <div className={styles.filterSection}>
                  <span className={styles.sectionLabel}>
                    <span className="material-symbols-outlined">category</span>
                    Thể loại
                  </span>
                  <div className={styles.categoryList}>
                    <label className={styles.categoryItem}>
                      <div className={styles.checkboxGroup}>
                        <input type="radio" name="category" checked={categoryId === 'all'} onChange={() => setCategoryId('all')} />
                        <span>Tất cả</span>
                      </div>
                    </label>
                    {categories.map((cat) => (
                      <label key={cat.id} className={styles.categoryItem}>
                        <div className={styles.checkboxGroup}>
                          <input type="radio" name="category" checked={categoryId === cat.id} onChange={() => setCategoryId(cat.id)} />
                          <span>{cat.name}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className={styles.divider}></div>

                {/* Thành phố */}
                <div className={styles.filterSection}>
                  <label className={styles.sectionLabel}>
                    <span className="material-symbols-outlined">location_on</span>
                    Thành phố
                  </label>
                  <div className={styles.selectWrapper}>
                    <select className={styles.select} value={city} onChange={e => setCity(e.target.value)}>
                      <option value="all">Tất cả thành phố</option>
                      {VIETNAM_CITIES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined">expand_more</span>
                  </div>
                </div>

                {/* Nút tác vụ */}
                <div className={styles.filterActions}>
                  <button className={styles.applyBtn} onClick={applyFilters}>
                    <span className="material-symbols-outlined" aria-hidden="true">check</span>
                    Áp dụng bộ lọc
                  </button>
                  <button className={styles.clearBtn} onClick={resetFilters}>
                    <span className="material-symbols-outlined" aria-hidden="true">close</span>
                    Xóa bộ lọc
                  </button>
                </div>
              </div>
            </aside>

            {/* Event Grid Section */}
            <section className={styles.content}>
              <div className={styles.resultsHeader}>
                <div className={styles.resultsTitle}>
                  <h1>Kết quả tìm kiếm</h1>
                  <p>Tìm thấy <span>{totalElements}</span> sự kiện</p>
                </div>
                <div className={styles.sortWrapper}>
                  <span>Sắp xếp:</span>
                  <div className={styles.selectWrapper}>
                    <select
                      className={styles.select}
                      value={sort}
                      onChange={(e) => handleSortChange(e.target.value)}
                    >
                      {searchString && <option value="relevant">Liên quan nhất</option>}
                      <option value="newest">Mới nhất</option>
                      <option value="oldest">Cũ nhất</option>
                    </select>
                    <span className="material-symbols-outlined">expand_more</span>
                  </div>
                </div>
              </div>
              
              <div className={styles.activeFilters}>
                {applied.categoryId !== 'all' || applied.city !== 'all' || searchString ? <span>Đang chọn:</span> : null}
                {searchString && (
                  <div className={styles.chip}>
                    <span className="material-symbols-outlined">search</span>
                    Từ khóa: {searchString}
                    <button aria-label="Xóa từ khóa" onClick={() => removeFilter('search')}><span className="material-symbols-outlined">close</span></button>
                  </div>
                )}
                {applied.categoryId !== 'all' && categoryName && (
                  <div className={styles.chip}>
                    <span className="material-symbols-outlined">music_note</span>
                    {categoryName}
                    <button aria-label="Xóa bộ lọc thể loại" onClick={() => removeFilter('categoryId')}><span className="material-symbols-outlined">close</span></button>
                  </div>
                )}
                {applied.city !== 'all' && (
                  <div className={styles.chip}>
                    <span className="material-symbols-outlined">location_on</span>
                    {applied.city}
                    <button aria-label="Xóa bộ lọc thành phố" onClick={() => removeFilter('city')}><span className="material-symbols-outlined">close</span></button>
                  </div>
                )}
              </div>

              {loading ? (
                <div className={styles.loading}>Đang tải danh sách sự kiện...</div>
              ) : error ? (
                <div className={styles.empty} role="alert"><p>{error}</p><button className={styles.applyBtn} onClick={() => setRevision(value => value + 1)}>Thử lại</button></div>
              ) : sortedEvents.length > 0 ? (
                <div className={styles.grid}>
                  {sortedEvents.map(event => (
                    <EventCard key={event.id} event={event} linkState={searchSessionId ? { recSessionId: searchSessionId } : undefined} />
                  ))}
                </div>
              ) : (
                <div className={styles.empty}>
                  <h3>Không tìm thấy sự kiện nào</h3>
                  <p>Vui lòng thử lại với bộ lọc khác.</p>
                </div>
              )}
              {!error && totalPages > 1 && (
                <nav className={styles.pagination} aria-label="Phân trang sự kiện">
                  <span className={styles.paginationInfo}>
                    Hiển thị {page * pageSize + 1} – {Math.min((page + 1) * pageSize, totalElements)} trong số {totalElements} sự kiện
                  </span>

                  <div className={styles.pageControls}>
                    <button
                      type="button"
                      className={styles.pageBtn}
                      disabled={loading || page === 0}
                      onClick={() => changePage(page - 1)}
                    >
                      &larr; Trước
                    </button>

                    {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
                      let pNum = page - 2 + idx
                      if (page < 2) pNum = idx
                      if (pNum >= totalPages) return null
                      return (
                        <button
                          key={pNum}
                          type="button"
                          className={`${styles.pageBtn} ${page === pNum ? styles.active : ''}`}
                          onClick={() => changePage(pNum)}
                        >
                          {pNum + 1}
                        </button>
                      )
                    })}

                    <button
                      type="button"
                      className={styles.pageBtn}
                      disabled={loading || page + 1 >= totalPages}
                      onClick={() => changePage(page + 1)}
                    >
                      Sau &rarr;
                    </button>
                  </div>
                </nav>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
