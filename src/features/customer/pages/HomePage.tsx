import { useEffect, useState } from 'react'
import { getPublicEvents } from '../api/event-api'
import type { PublicEventSummaryResponse } from '../types/event'
import { EventCard } from '../components/EventCard'
import { CustomerHeader } from '../components/CustomerHeader'
import { VIETNAM_CITIES } from '../../../constants/cities'
import { useAuth } from '../../auth/hooks/useAuth'
import { RecommendationFeed, RecommendationHero, useRecommendationFeed } from '../../recommendation'
import type { FeedCard } from '../../recommendation'
import styles from './HomePage.module.css'

const PAGE_SIZE = 12

/** Sự kiện của backend đổi sang dạng thẻ banner, dùng khi AI service không chạy */
function toHeroCard(event: PublicEventSummaryResponse): FeedCard {
  return {
    event: {
      id: event.id,
      name: event.name,
      thumbnailImageUrl: event.thumbnailImageUrl,
      startTime: event.startTime,
      endTime: event.endTime,
      city: event.city,
      categoryName: event.categoryName,
      startingPrice: event.startingPrice ?? 0,
    },
    sessionId: '',
  }
}

export function HomePage() {
  const [events, setEvents] = useState<PublicEventSummaryResponse[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedCity, setSelectedCity] = useState<string>('all')
  const { user } = useAuth()
  const feed = useRecommendationFeed(user !== null)
  // AI service tắt hoặc chưa có gợi ý: banner lấy sự kiện nổi bật từ backend
  const heroCards = feed.cards.length > 0 || feed.loading ? feed.cards : events.map(toHeroCard)

  useEffect(() => {
    setLoading(true)
    getPublicEvents({
      page,
      size: PAGE_SIZE,
      city: selectedCity === 'all' ? undefined : selectedCity,
    })
      .then((res) => {
        setEvents(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
      })
      .catch((err) => console.error('Lỗi khi tải sự kiện nổi bật:', err))
      .finally(() => setLoading(false))
  }, [page, selectedCity])

  return (
    <div className={styles.page}>
      <CustomerHeader />
      
      <main className={styles.main}>
        {/* BANNER: các gợi ý đầu tiên, trượt qua lại được */}
        {/* Có danh sách gợi ý mới (vd vừa đăng nhập) thì banner bắt đầu lại từ gợi ý 1 */}
        <RecommendationHero
          key={heroCards[0]?.sessionId}
          cards={heroCards}
          loading={feed.loading || loading}
        />

        {/* GỢI Ý TỪ AI SERVICE: 12 sự kiện / lần, bấm "Xem thêm" ra 12 sự kiện tiếp.
            Đã đăng nhập: sự kiện thích nhất + sự kiện giống; khách: sự kiện hot / sắp diễn ra */}
        <RecommendationFeed
          loggedIn={user !== null}
          cards={feed.cards}
          hasMore={feed.hasMore}
          loading={feed.loading}
          failed={feed.failed}
          onLoadMore={feed.loadMore}
        />

        {/* SỰ KIỆN NỔI BẬT */}
        <section id="featured-events-section" className={styles.featuredSection}>
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <div className={styles.headerLeft}>
                <div className={styles.sectionSubtitle}>
                  <span className={styles.subtitleDot}></span>
                  Tuyển chọn đặc sắc
                </div>
                <h2 className={styles.sectionTitle}>Sự kiện nổi bật</h2>
              </div>
              
              {/* City Filter Dropdown */}
              <div className={styles.filterSelectWrapper}>
                <span className={`material-symbols-outlined ${styles.filterSelectLeadingIcon}`}>
                  location_on
                </span>
                <select
                  className={`${styles.cityFilterSelect} ${selectedCity !== 'all' ? styles.cityFilterSelectActive : ''}`}
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value)
                    setPage(0)
                  }}
                  aria-label="Lọc theo thành phố"
                >
                  <option value="all">Tất cả thành phố</option>
                  {VIETNAM_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <span className={`material-symbols-outlined ${styles.filterSelectIcon}`}>
                  expand_more
                </span>
              </div>
            </div>
            
            {loading ? (
              <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748b' }}>
                Đang tải danh sách sự kiện...
              </div>
            ) : events.length > 0 ? (
              <div className={styles.grid}>
                {events.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748b' }}>
                Không tìm thấy sự kiện nào phù hợp.
              </div>
            )}

            {/* Phân trang sự kiện như ảnh 2 */}
            {totalPages > 1 && (
              <div className={styles.pagination}>
                <span className={styles.paginationInfo}>
                  Hiển thị {page * PAGE_SIZE + 1} – {Math.min((page + 1) * PAGE_SIZE, totalElements)} trong số {totalElements} sự kiện
                </span>

                <div className={styles.pageControls}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    onClick={() => {
                      setPage((p) => Math.max(0, p - 1))
                      document.getElementById('featured-events-section')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    disabled={page === 0}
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
                        onClick={() => {
                          setPage(pNum)
                          document.getElementById('featured-events-section')?.scrollIntoView({ behavior: 'smooth' })
                        }}
                      >
                        {pNum + 1}
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    className={styles.pageBtn}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages - 1, p + 1))
                      document.getElementById('featured-events-section')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    disabled={page >= totalPages - 1}
                  >
                    Sau &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
