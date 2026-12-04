import { useEffect, useRef } from 'react'
import { sendViewLog, sendViewLogOnUnload } from '../api/recommendation-api'

interface Options {
  eventId: number
  /** Mã phiên gợi ý nếu user mở trang từ card gợi ý */
  sessionId?: string
  /** Chỉ gửi khi đã đăng nhập: AI service lấy user từ JWT, khách gửi lên sẽ bị 401 */
  enabled: boolean
}

// StrictMode (chế độ dev) gắn rồi gỡ component ngay lập tức để kiểm tra:
// lần gỡ giả đó chỉ kéo dài vài mili giây, không phải 1 lần xem thật nên không gửi
const MIN_VIEW_MS = 500

/**
 * Đo thời gian user ở trang chi tiết sự kiện (chỉ tính lúc tab đang hiện)
 * và gửi 1 log VIEW cho AI service khi rời trang, đổi sang sự kiện khác hoặc đóng tab.
 */
export function useViewTracking({ eventId, sessionId = '', enabled }: Options) {
  // Giữ mã phiên mới nhất mà không phải bắt đầu đo lại khi nó đổi
  const sessionRef = useRef(sessionId)
  useEffect(() => {
    sessionRef.current = sessionId
  }, [sessionId])

  useEffect(() => {
    if (!enabled || !eventId) return

    let visibleMs = 0
    let visibleSince: number | null = document.visibilityState === 'visible' ? Date.now() : null
    let sent = false

    function totalVisibleMs() {
      return visibleMs + (visibleSince === null ? 0 : Date.now() - visibleSince)
    }

    function makePayload() {
      return {
        event_id: eventId,
        view_seconds: Math.round(totalVisibleMs() / 1000),
        session_id: sessionRef.current,
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden' && visibleSince !== null) {
        visibleMs += Date.now() - visibleSince
        visibleSince = null
      } else if (document.visibilityState === 'visible' && visibleSince === null) {
        visibleSince = Date.now()
      }
    }

    function handlePageHide() {
      if (sent) return
      sent = true
      sendViewLogOnUnload(makePayload())
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handlePageHide)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handlePageHide)
      if (sent || totalVisibleMs() < MIN_VIEW_MS) return
      sent = true
      // Log chỉ để tính điểm gợi ý: gửi lỗi thì bỏ qua, không làm phiền user
      sendViewLog(makePayload()).catch(() => undefined)
    }
  }, [eventId, enabled])
}
