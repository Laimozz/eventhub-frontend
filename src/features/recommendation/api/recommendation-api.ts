import { httpClient } from '../../../lib/http-client'
import type { RecommendKind, RecommendResponse } from '../types/recommendation'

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

function recommendPath(kind: RecommendKind, eventId?: number) {
  if (kind === 'similar') return `${AI_SERVICE_PREFIX}/recommend/similar/${eventId}`
  return `${AI_SERVICE_PREFIX}/recommend/${kind}`
}

export async function getRecommendations(
  kind: RecommendKind,
  options: { topK?: number; eventId?: number; signal?: AbortSignal } = {},
): Promise<RecommendResponse> {
  const response = await httpClient.get<RecommendResponse>(recommendPath(kind, options.eventId), {
    params: options.topK ? { top_k: options.topK } : undefined,
    signal: options.signal,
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
