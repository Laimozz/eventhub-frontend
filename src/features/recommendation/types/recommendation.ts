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
  /** Mỗi loại gợi ý chỉ điền 1-2 trường điểm dưới đây */
  interestScore?: number
  relatedScore?: number
  hotScore?: number
  soldTicketCount?: number
  similarity?: number
}

export interface RecommendResponse {
  user_id: number
  /** Mã phiên gợi ý. Gửi lại trong log VIEW khi user bấm vào card. Rỗng nếu không tạo phiên */
  session_id: string
  event_list: RecommendedEvent[]
}

/** interest: đang quan tâm, related: liên quan, hot: đang hot, similar: giống 1 sự kiện */
export type RecommendKind = 'interest' | 'related' | 'hot' | 'similar'

/** Router state gửi kèm khi bấm card gợi ý, trang chi tiết đọc lại để gửi log VIEW */
export interface RecommendNavigationState {
  recSessionId?: string
}
