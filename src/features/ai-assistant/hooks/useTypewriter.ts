import { useEffect, useState } from 'react'

const TICK_MS = 22
/** Câu dài thì mỗi nhịp hiện nhiều chữ hơn, để không câu nào gõ quá khoảng 1,5 giây */
const MAX_TICKS = 70

/** Hiện dần từng chữ của câu trả lời. enabled = false thì hiện đủ ngay (tin nhắn cũ) */
export function useTypewriter(text: string, enabled: boolean) {
  const [shownLength, setShownLength] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const step = Math.max(1, Math.ceil(text.length / MAX_TICKS))
    let length = 0
    const timer = window.setInterval(() => {
      length += step
      setShownLength(length)
      if (length >= text.length) window.clearInterval(timer)
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [enabled, text])

  const done = !enabled || shownLength >= text.length
  return { shownText: done ? text : text.slice(0, shownLength), done }
}
