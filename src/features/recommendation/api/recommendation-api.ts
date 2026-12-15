import { httpClient } from '../../../lib/http-client'
import type { FeedResponse, RecommendResponse, RecommendedEvent } from '../types/recommendation'
import type {
  PublicEventStatus,
  PublicEventSummaryResponse,
  TicketSalesStatus,
} from '../../customer/types/event'

// AI service chạy như 1 server riêng (cổng 8000). Frontend gọi qua proxy /api/ai-service
// (vite.config.ts và docker/nginx): đường dẫn bắt đầu bằng /api thì trình duyệt mới gửi
// cookie access_token, AI service tự đọc JWT để biết user. Dùng chung httpClient để
// token hết hạn (401) được tự refresh như các API khác.
const AI_SERVICE_PREFIX = '/ai-service'

// Ghi lại để gửi log khi đóng tab (sendBeacon không đi qua axios)
const VIEW_LOG_URL = `${httpClient.defaults.baseURL ?? '/api'}${AI_SERVICE_PREFIX}/log`

export interface ViewLogPayload {
  event_id: number
  view_seconds: number
  /** Mã phiên gợi ý nếu user mở sự kiện từ card gợi ý, còn lại để trống */
  session_id: string
}

/** Sự kiện giống 1 sự kiện (mục "Có thể bạn cũng thích" ở trang chi tiết) */
export async function getSimilarEvents(eventId: number, signal?: AbortSignal): Promise<RecommendResponse> {
  const response = await httpClient.get<RecommendResponse>(
    `${AI_SERVICE_PREFIX}/recommend/similar/${eventId}`,
    { signal },
  )
  return response.data
}

/**
 * 1 part (12 sự kiện) của mục "Gợi ý cho bạn". Lần đầu: partOfSections = 0, sessionId rỗng.
 * Bấm "Xem thêm": partOfSections + 1 và sessionId vừa nhận, AI service trả 12 sự kiện tiếp
 * (không lặp lại)
 */
export async function getRecommendationFeed(
  partOfSections: number,
  sessionId: string,
  signal?: AbortSignal,
): Promise<FeedResponse> {
  const response = await httpClient.get<FeedResponse>(`${AI_SERVICE_PREFIX}/recommend/feed`, {
    params: { part_of_sections: partOfSections, session_id: sessionId || undefined },
    signal,
  })
  return response.data
}

/** Gửi log VIEW khi rời trang chi tiết trong app (đi qua httpClient để tự refresh token) */
export async function sendViewLog(payload: ViewLogPayload): Promise<void> {
  await httpClient.post(`${AI_SERVICE_PREFIX}/log`, payload)
}

/**
 * Gửi log VIEW khi đóng tab / tải lại trang: request thường có thể bị trình duyệt hủy,
 * sendBeacon thì vẫn được gửi đi. Trả về false nếu trình duyệt không nhận.
 */
export function sendViewLogOnUnload(payload: ViewLogPayload): boolean {
  if (typeof navigator.sendBeacon !== 'function') return false
  const body = new Blob([JSON.stringify(payload)], { type: 'application/json' })
  return navigator.sendBeacon(VIEW_LOG_URL, body)
}

interface AiSearchResponse {
  query: string
  /** Mã phiên tìm kiếm (chỉ khi đã đăng nhập): gửi kèm log VIEW để sự kiện được cộng điểm thưởng */
  session_id?: string
  event_list: (RecommendedEvent & { status?: string | null; salesStatus?: string | null })[]
}

/**
 * Tìm sự kiện chưa kết thúc bằng AI (vector + từ khóa, gõ không dấu vẫn ra, tự lọc kết quả
 * không liên quan). Kết quả xếp theo độ liên quan, đổi sang kiểu sự kiện của backend để
 * dùng lại được các component hiển thị sẵn có.
 */
export async function searchEventsByAi(
  query: string,
  topK: number,
  signal?: AbortSignal,
): Promise<{ events: PublicEventSummaryResponse[]; sessionId: string }> {
  const response = await httpClient.get<AiSearchResponse>(`${AI_SERVICE_PREFIX}/search`, {
    params: { q: query, top_k: topK },
    signal,
  })
  const events = response.data.event_list.map((event) => ({
    id: event.id,
    name: event.name,
    thumbnailImageUrl: event.thumbnailImageUrl ?? null,
    startTime: event.startTime,
    endTime: event.endTime,
    city: event.city ?? '',
    startingPrice: event.startingPrice,
    status: (event.status ?? 'APPROVED') as PublicEventStatus,
    salesStatus: (event.salesStatus ?? 'UNAVAILABLE') as TicketSalesStatus,
    categoryName: event.categoryName ?? undefined,
  }))
  return { events, sessionId: response.data.session_id ?? '' }
}
