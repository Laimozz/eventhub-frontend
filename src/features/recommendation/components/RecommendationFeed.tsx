import { ChevronDown, Sparkles } from 'lucide-react'
import { feedReason } from '../format-event'
import type { FeedCard } from '../types/recommendation'
import { RecommendEventCard } from './RecommendEventCard'
import styles from './RecommendationSection.module.css'

interface RecommendationFeedProps {
  loggedIn: boolean
  /** Dữ liệu từ useRecommendationFeed (trang chủ tải 1 lần, dùng chung với banner) */
  cards: FeedCard[]
  hasMore: boolean
  loading: boolean
  failed: boolean
  onLoadMore: () => void
}

const SKELETON_COUNT = 8

/**
 * Mục "Gợi ý cho bạn": mỗi lần 12 sự kiện (6 sự kiện bạn thích nhất + 6 sự kiện giống),
 * bấm "Xem thêm" thì AI service trả 12 sự kiện tiếp, xa dần sở thích, không lặp lại.
 * Phải bấm "Xem thêm" nhiều lần mới tìm được sự kiện muốn xem thì các sự kiện ở trên bị trừ điểm.
 */
export function RecommendationFeed({
  loggedIn,
  cards,
  hasMore,
  loading,
  failed,
  onLoadMore,
}: RecommendationFeedProps) {
  if (failed || (!loading && cards.length === 0)) return null

  return (
    <section className={styles.section} aria-busy={loading}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.subtitle}>
            <span className={styles.dot} />
            {loggedIn ? 'Dựa trên những sự kiện bạn đã xem, tìm kiếm và đặt vé' : 'Bán vé nhanh nhất thời gian gần đây'}
          </p>
          <h2 className={styles.title}>
            <span>{loggedIn ? 'Gợi ý cho bạn' : 'Đang hot'}</span>
            <span className={styles.aiBadge}>
              <Sparkles size={13} />
              AI
            </span>
          </h2>
        </header>

        <div className={styles.grid}>
          {cards.map((card) => (
            <RecommendEventCard
              key={card.event.id}
              event={card.event}
              sessionId={card.sessionId}
              reason={feedReason(card.event)}
            />
          ))}
          {loading &&
            Array.from({ length: cards.length === 0 ? SKELETON_COUNT : 4 }, (_, index) => (
              <div key={`skeleton-${index}`} className={styles.skeleton} aria-hidden="true" />
            ))}
        </div>

        {hasMore && !loading && (
          <div className={styles.moreRow}>
            <button type="button" className={styles.moreButton} onClick={onLoadMore}>
              Xem thêm sự kiện
              <ChevronDown size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
