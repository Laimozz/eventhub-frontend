import { useEffect, useState } from 'react'
import { getRecommendationFeed } from '../api/recommendation-api'
import type { FeedCard } from '../types/recommendation'

/**
 * Dữ liệu gợi ý của trang chủ, dùng chung cho banner và mục "Gợi ý cho bạn".
 * Chỉ gọi API 1 lần cho cả hai: mỗi lần gọi part 0 là AI service mở 1 phiên mới và
 * đóng phiên cũ để tính điểm, gọi 2 lần sẽ làm sai điểm yêu thích.
 */
export function useRecommendationFeed(loggedIn: boolean) {
  const [cards, setCards] = useState<FeedCard[]>([])
  const [sessionId, setSessionId] = useState('')
  const [nextPart, setNextPart] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  // Part 0: mỗi lần mở trang chủ (F5, quay lại từ trang chi tiết) là 1 phiên mới,
  // AI service đóng phiên cũ và tính điểm
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setCards([])
    getRecommendationFeed(0, '', controller.signal)
      .then((data) => {
        setCards(data.event_list.map((event) => ({ event, sessionId: data.session_id })))
        setSessionId(data.session_id)
        setNextPart(data.part + 1)
        setHasMore(data.has_more)
        setFailed(false)
        setLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      })
    return () => controller.abort()
  }, [loggedIn])

  function loadMore() {
    setLoading(true)
    getRecommendationFeed(nextPart, sessionId)
      .then((data) => {
        setCards((previous) => {
          const shownIds = new Set(previous.map((card) => card.event.id))
          const added = data.event_list
            .filter((event) => !shownIds.has(event.id))
            .map((event) => ({ event, sessionId: data.session_id }))
          return [...previous, ...added]
        })
        setSessionId(data.session_id)
        setNextPart(data.part + 1)
        setHasMore(data.has_more)
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoading(false))
  }

  return { cards, hasMore, loading, failed, loadMore }
}
