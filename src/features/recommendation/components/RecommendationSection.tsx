import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { useRecommendations } from '../hooks/useRecommendations'
import type { RecommendKind } from '../types/recommendation'
import { RecommendEventCard } from './RecommendEventCard'
import styles from './RecommendationSection.module.css'

interface RecommendationSectionProps {
  kind: RecommendKind
  title: string
  subtitle: string
  /** false: không gọi API, không hiện gì (ví dụ mục cá nhân hóa khi chưa đăng nhập) */
  enabled?: boolean
  topK?: number
  /** Bắt buộc với kind = 'similar' */
  eventId?: number
  /** Hiện khi AI không có gợi ý hoặc AI service không trả lời (mặc định ẩn cả mục) */
  fallback?: ReactNode
}

const SKELETON_COUNT = 4

export function RecommendationSection({
  kind,
  title,
  subtitle,
  enabled = true,
  topK,
  eventId,
  fallback = null,
}: RecommendationSectionProps) {
  const { events, sessionId, loading } = useRecommendations(kind, { enabled, topK, eventId })

  if (!enabled) return null
  if (!loading && events.length === 0) return <>{fallback}</>

  return (
    <section className={styles.section} aria-busy={loading}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.subtitle}>
            <span className={styles.dot} />
            {subtitle}
          </p>
          <h2 className={styles.title}>
            <span>{title}</span>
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
                <RecommendEventCard key={event.id} event={event} kind={kind} sessionId={sessionId} />
              ))}
        </div>
      </div>
    </section>
  )
}
