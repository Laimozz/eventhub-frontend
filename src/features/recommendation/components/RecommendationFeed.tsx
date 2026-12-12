import { useEffect, useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import { getRecommendationFeed } from '../api/recommendation-api'
import { feedReason } from '../format-event'
import type { RecommendedEvent } from '../types/recommendation'
import { RecommendEventCard } from './RecommendEventCard'
import styles from './RecommendationSection.module.css'

interface RecommendationFeedProps {
  /** Đổi đăng nhập / đăng xuất thì tải lại từ trang đầu */
  loggedIn: boolean
}

interface FeedCard {
  event: RecommendedEvent
  /** Mã phiên của trang chứa card (gửi kèm khi bấm card) */
  sessionId: string
}

const SKELETON_COUNT = 8

/**
 * Mục "Gợi ý cho bạn": mỗi lần 12 sự kiện (6 sự kiện bạn thích nhất + 6 sự kiện giống),
 * bấm "Xem thêm" thì AI service trả 12 sự kiện tiếp, xa dần sở thích, không lặp lại.
 * Phải bấm "Xem thêm" nhiều lần mới tìm được sự kiện muốn xem thì các sự kiện ở trên bị trừ điểm.
 */
export function RecommendationFeed({ loggedIn }: RecommendationFeedProps) {
  const [cards, setCards] = useState<FeedCard[]>([])
  const [sessionId, setSessionId] = useState('')
  const [nextPart, setNextPart] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  // Part 0: mỗi lần mở trang chủ (F5, quay lại từ trang chi tiết) là 1 phiên mới,
  // AI service đóng phiên cũ và tính điểm
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setCards([])
    getRecommendationFeed(0, '', controller.signal)
      .then((data) => {
        setCards(data.event_list.map((event) => ({ event, sessionId: data.session_id })))
        setSessionId(data.session_id)
        setNextPart(data.part + 1)
        setHasMore(data.has_more)
        setFailed(false)
        setLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      })
    return () => controller.abort()
  }, [loggedIn])

  function loadMore() {
    setLoading(true)
    getRecommendationFeed(nextPart, sessionId)
      .then((data) => {
        setCards((previous) => {
          const shownIds = new Set(previous.map((card) => card.event.id))
          const added = data.event_list
            .filter((event) => !shownIds.has(event.id))
            .map((event) => ({ event, sessionId: data.session_id }))
          return [...previous, ...added]
        })
        setSessionId(data.session_id)
        setNextPart(data.part + 1)
        setHasMore(data.has_more)
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoading(false))
  }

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
            <button type="button" className={styles.moreButton} onClick={loadMore}>
              Xem thêm 12 sự kiện
              <ChevronDown size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
