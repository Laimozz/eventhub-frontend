import { useEffect, useState } from 'react'
import { getRecommendations } from '../api/recommendation-api'
import type { RecommendedEvent, RecommendKind } from '../types/recommendation'

interface Options {
  /** false: không gọi API (ví dụ khách chưa đăng nhập với mục cần đăng nhập) */
  enabled?: boolean
  topK?: number
  /** Bắt buộc với kind = 'similar' */
  eventId?: number
}

interface LoadedResult {
  /** Kết quả này thuộc lần gọi nào (đổi kind / sự kiện thì không dùng kết quả cũ) */
  requestKey: string
  events: RecommendedEvent[]
  sessionId: string
  /** AI service không trả lời được (đang tắt, lỗi mạng...). Giao diện chỉ cần ẩn mục gợi ý */
  failed: boolean
}

export function useRecommendations(kind: RecommendKind, options: Options = {}) {
  const { enabled = true, topK, eventId } = options
  const canLoad = enabled && (kind !== 'similar' || Boolean(eventId))
  const requestKey = canLoad ? `${kind}:${eventId ?? ''}:${topK ?? ''}` : ''
  const [result, setResult] = useState<LoadedResult | null>(null)

  useEffect(() => {
    if (requestKey === '') return
    const controller = new AbortController()
    getRecommendations(kind, { topK, eventId, signal: controller.signal })
      .then((data) => {
        setResult({ requestKey, events: data.event_list, sessionId: data.session_id, failed: false })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setResult({ requestKey, events: [], sessionId: '', failed: true })
      })
    return () => controller.abort()
  }, [requestKey, kind, topK, eventId])

  // Chỉ dùng kết quả của đúng lần gọi hiện tại
  const current = result !== null && result.requestKey === requestKey ? result : null
  return {
    events: current?.events ?? [],
    /** Mã phiên gợi ý của danh sách đang hiển thị (gửi kèm khi user bấm card) */
    sessionId: current?.sessionId ?? '',
    loading: requestKey !== '' && current === null,
    failed: current?.failed ?? false,
  }
}
