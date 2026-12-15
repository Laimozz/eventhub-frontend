import type { RecommendedEvent } from './types/recommendation'

const TIME_ZONE = 'Asia/Ho_Chi_Minh'

/** AI service trả giờ UTC không có hậu tố Z (2026-12-01T19:30:00): thêm Z để trình duyệt hiểu là UTC */
export function parseUtc(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`)
}

export function formatEventDate(value: string) {
  const date = parseUtc(value)
  return {
    day: date.toLocaleDateString('vi-VN', { day: '2-digit', timeZone: TIME_ZONE }),
    month: `Th${date.toLocaleDateString('vi-VN', { month: 'numeric', timeZone: TIME_ZONE })}`,
    full: `${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE })} · ${date.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TIME_ZONE })}`,
  }
}

export function formatPrice(price: number) {
  return price > 0 ? `${new Intl.NumberFormat('vi-VN').format(price)} VNĐ` : 'Miễn phí'
}

/** Lý do 1 sự kiện có trong mục "Gợi ý cho bạn" */
export function feedReason(event: RecommendedEvent): string {
  switch (event.feedSource) {
    case 'favorite':
      return 'Bạn đang quan tâm'
    case 'similar':
      return 'Giống sự kiện bạn thích'
    case 'hot':
      return 'Đang hot'
    default:
      return 'Sắp diễn ra'
  }
}

/** Lý do ở mục "Có thể bạn cũng thích" (trang chi tiết) */
export function similarReason(event: RecommendedEvent): string {
  return event.similarity != null ? `Giống ${Math.round(event.similarity * 100)}%` : 'Sự kiện tương tự'
}
