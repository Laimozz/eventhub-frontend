import { useEffect, useState, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { getSimilarEvents } from '../api/recommendation-api'
import { similarReason } from '../format-event'
import type { RecommendResponse } from '../types/recommendation'
import { RecommendEventCard } from './RecommendEventCard'
import styles from './RecommendationSection.module.css'

interface SimilarEventsSectionProps {
  eventId: number
  /** Hiện khi AI không có gợi ý hoặc AI service không trả lời (mặc định ẩn cả mục) */
  fallback?: ReactNode
}

const SKELETON_COUNT = 4

/** Mục "Có thể bạn cũng thích" ở trang chi tiết: sự kiện có nội dung gần giống (vector) */
export function SimilarEventsSection({ eventId, fallback = null }: SimilarEventsSectionProps) {
  // Kết quả kèm eventId để đổi sang sự kiện khác thì không hiện kết quả cũ
  const [result, setResult] = useState<{ eventId: number; data: RecommendResponse | null } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getSimilarEvents(eventId, controller.signal)
      .then((data) => setResult({ eventId, data }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ eventId, data: null })
      })
    return () => controller.abort()
  }, [eventId])

  const loading = result === null || result.eventId !== eventId
  const events = loading ? [] : (result.data?.event_list ?? [])
  if (!loading && events.length === 0) return <>{fallback}</>

  return (
    <section className={styles.section} aria-busy={loading}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.subtitle}>
            <span className={styles.dot} />
            Sự kiện có nội dung gần giống
          </p>
          <h2 className={styles.title}>
            <span>Có thể bạn cũng thích</span>
            <span className={styles.aiBadge}>
              <Sparkles size={13} />
              AI
            </span>
          </h2>
        </header>

        <div className={styles.grid}>
          {loading
            ? Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <div key={index} className={styles.skeleton} aria-hidden="true" />
              ))
            : events.map((event) => (
                <RecommendEventCard
                  key={event.id}
                  event={event}
                  sessionId={result?.data?.session_id ?? ''}
                  reason={similarReason(event)}
                />
              ))}
        </div>
      </div>
    </section>
  )
}
