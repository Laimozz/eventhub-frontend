import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getPublicEvents } from '../api/event-api'
import type { PublicEventSummaryResponse } from '../types/event'
import { EventCard } from '../components/EventCard'
import { CustomerHeader } from '../components/CustomerHeader'
import { VIETNAM_CITIES } from '../../../constants/cities'
import { useAuth } from '../../auth/hooks/useAuth'
import { RecommendationSection } from '../../recommendation'
import styles from './HomePage.module.css'

const PAGE_SIZE = 12

export function HomePage() {
  const [events, setEvents] = useState<PublicEventSummaryResponse[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedCity, setSelectedCity] = useState<string>('all')
  const { user } = useAuth()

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
        {/* HERO SECTION */}
        <section className={styles.heroSection}>
          <div className={styles.heroBg1}></div>
          <div className={styles.heroBg2}></div>
          
          <div className={styles.heroContainer}>
            <div className={styles.heroCard}>
              <div 
                className={styles.heroImage} 
                style={{ backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDhSXTRRyZK0qU08BcTHIs1ZcZysBHO7DmoQnucdkQ4W_XrY9lv-dc5zheHQM5AIJeEBlY6Qz1nsCDWGc_QvT5QbiTYJ5yYYLtAKoLhGGXsvYglN6ysEFtwPij9SRSGZEyj6hsy4dcWsoHN38q11kXYGBuoMQje_YQJWxSVXJW63xMQtSSCpM08a50QAL3TbdslblqhFk76F6IrmWAwxVa07rDJ6kBWWBH9g6xLt60R603Le4Hjo36p')` }}
              >
                <div className={styles.overlayBottom}></div>
                <div className={styles.overlayLeft}></div>
                
                <div className={styles.heroContent}>
                  {/* Tag nổi bật */}
                  <div className={styles.tags}>
                    <span className={styles.tagHot}>
                      <span className={styles.dotPulse}></span>
                      Sự kiện hot nhất tuần
                    </span>
                    <span className={styles.tagExclusive}>
                      <span className="material-symbols-outlined text-[14px]">verified</span>
                      Bán vé độc quyền TicketBox
                    </span>
                  </div>
                  
                  {/* Tên sự kiện */}
                  <div className={styles.titleGroup}>
                    <p className={styles.tourName}>Mega Live Tour 2025</p>
                    <h1 className={styles.mainTitle}>
                      LUMINOUS SOUND FESTIVAL 2025
                    </h1>
                  </div>
                  
                  {/* Thời gian & Địa điểm */}
                  <div className={styles.eventInfo}>
                    <div className={styles.infoItem}>
                      <span className="material-symbols-outlined">schedule</span>
                      <span>20:00 • Thứ 7, 26/04/2025</span>
                    </div>
                    <div className={styles.infoItem}>
                      <span className="material-symbols-outlined">location_on</span>
                      <span>Sân vận động Quân khu 7, TP. Hồ Chí Minh</span>
                    </div>
                  </div>
                  
                  {/* Giá vé & Nút */}
                  <div className={styles.actionGroup}>
                    <div className={styles.priceInfo}>
                      <span className={styles.priceLabel}>Giá vé chỉ từ</span>
                      <span className={styles.priceValue}>450.000 VNĐ</span>
                    </div>
                    <div className={styles.buttons}>
                      <Link to="/customer/explore" className={styles.btnPrimary}>
                        <span>Khám phá ngay</span>
                        <span className="material-symbols-outlined">arrow_forward</span>
                      </Link>
                      <button className={styles.btnBookmark} title="Lưu sự kiện">
                        <span className="material-symbols-outlined">bookmark_add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Carousel navigation tabs */}
              <div className={styles.carouselNav}>
                <div className={styles.tabs}>
                  <span className={styles.tabsLabel}>Sự kiện tiêu điểm:</span>
                  <button className={styles.tabActive}>
                    <span className={styles.tabDot}></span>
                    Luminous Sound Festival
                  </button>
                  <button className={styles.tabItem}>Anh Trai Say Hi - Live Concert</button>
                  <button className={styles.tabItem}>Hà Anh Tuấn - Chân Trời Rực Rỡ</button>
                </div>
                <div className={styles.carouselControls}>
                  <button className={styles.controlBtn}>
                    <span className="material-symbols-outlined">chevron_left</span>
                  </button>
                  <span className={styles.pageIndicator}>01 / 03</span>
                  <button className={styles.controlBtn}>
                    <span className="material-symbols-outlined">chevron_right</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GỢI Ý TỪ AI SERVICE: 2 mục cá nhân hóa cần đăng nhập, mục "đang hot" ai cũng xem được */}
        <RecommendationSection
          kind="interest"
          enabled={user !== null}
          title="Dành riêng cho bạn"
          subtitle="Dựa trên những sự kiện bạn đã xem và đặt vé"
        />
        <RecommendationSection
          kind="related"
          enabled={user !== null}
          title="Có thể bạn sẽ thích"
          subtitle="Liên quan tới sự kiện bạn đang quan tâm"
        />
        <RecommendationSection
          kind="hot"
          title="Đang hot"
          subtitle="Bán vé nhanh nhất thời gian gần đây"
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
