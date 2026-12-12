import { Link } from 'react-router'
import { CalendarDays, MapPin, Sparkles, Ticket } from 'lucide-react'
import type { RecommendedEvent, RecommendNavigationState } from '../types/recommendation'
import { formatEventDate, formatPrice } from '../format-event'
import styles from './RecommendEventCard.module.css'

interface RecommendEventCardProps {
  event: RecommendedEvent
  /** Mã phiên gợi ý của danh sách chứa card này */
  sessionId: string
  /** Chữ lý do hiện trên ảnh, ví dụ "Giống sự kiện bạn thích" */
  reason: string
}

export function RecommendEventCard({ event, sessionId, reason }: RecommendEventCardProps) {
  const date = formatEventDate(event.startTime)
  // Trang chi tiết đọc lại mã phiên từ router state để gửi kèm log VIEW,
  // nhờ đó AI service biết card này đã được bấm (không bị trừ điểm khi đóng phiên)
  const navigationState: RecommendNavigationState = { recSessionId: sessionId }

  return (
    <Link to={`/customer/events/${event.id}`} state={navigationState} className={styles.card}>
      <div className={styles.imageWrapper}>
        {event.thumbnailImageUrl ? (
          <img src={event.thumbnailImageUrl} alt={event.name} className={styles.image} loading="lazy" />
        ) : (
          <div className={styles.imageFallback} aria-hidden="true">
            <Ticket size={36} />
          </div>
        )}
        <div className={styles.dateBadge}>
          <span className={styles.day}>{date.day}</span>
          <span className={styles.month}>{date.month}</span>
        </div>
        {event.categoryName && <span className={styles.category}>{event.categoryName}</span>}
        <span className={styles.reason}>
          <Sparkles size={12} />
          {reason}
        </span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title} title={event.name}>{event.name}</h3>
        <p className={styles.meta}>
          <CalendarDays size={14} />
          <span>{date.full}</span>
        </p>
        <p className={styles.meta}>
          <MapPin size={14} />
          <span className={styles.truncate}>{event.city || 'Chưa cập nhật'}</span>
        </p>
      </div>

      <div className={styles.footer}>
        <span className={styles.priceLabel}>Giá vé từ</span>
        <span className={styles.price}>{formatPrice(event.startingPrice)}</span>
      </div>
    </Link>
  )
}
