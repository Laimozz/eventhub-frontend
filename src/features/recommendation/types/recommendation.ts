// Kiểu dữ liệu trả về từ AI service (eventhub-ai, schemas/recommend_schema.py).
// Tên trường giữ nguyên như AI service trả về.

export interface RecommendedEvent {
  id: number
  name: string
  description?: string | null
  thumbnailImageUrl?: string | null
  bannerImageUrl?: string | null
  /** Giờ UTC, không có hậu tố Z, ví dụ 2026-12-01T19:30:00 */
  startTime: string
  endTime: string
  city?: string | null
  address?: string | null
  categoryName?: string | null
  startingPrice: number
  /** Mục "Gợi ý cho bạn": sự kiện lấy từ đâu */
  feedSource?: FeedSource
  /** Điểm theo nguồn (chỉ có 1 trường): favorite -> interestScore, similar -> relatedScore,
   *  hot -> hotScore; mục "Có thể bạn cũng thích" -> similarity */
  interestScore?: number
  relatedScore?: number
  hotScore?: number
  similarity?: number
}

export interface RecommendResponse {
  user_id: number
  /** Mã phiên gợi ý. Gửi lại trong log VIEW khi user bấm vào card. Rỗng nếu không tạo phiên */
  session_id: string
  event_list: RecommendedEvent[]
}

/**
 * Nguồn của 1 sự kiện trong mục "Gợi ý cho bạn":
 * favorite: user thích nhất (từ log hành vi), similar: giống các sự kiện user thích,
 * hot: đang bán chạy, upcoming: sắp diễn ra (lấp chỗ trống)
 */
export type FeedSource = 'favorite' | 'similar' | 'hot' | 'upcoming'

export interface FeedResponse {
  user_id: number
  /** Gửi lại khi bấm "Xem thêm" (để không lặp sự kiện) và khi user bấm vào card */
  session_id: string
  /** Part vừa trả (0 = lần hiện đầu, mỗi lần bấm "Xem thêm" tăng 1) */
  part: number
  has_more: boolean
  event_list: RecommendedEvent[]
}

/** Router state gửi kèm khi bấm card gợi ý, trang chi tiết đọc lại để gửi log VIEW */
export interface RecommendNavigationState {
  recSessionId?: string
}

/** 1 card gợi ý trên màn hình */
export interface FeedCard {
  event: RecommendedEvent
  /** Mã phiên của lần tải chứa card (gửi kèm khi bấm card). Rỗng nếu không phải gợi ý của AI */
  sessionId: string
}
