import { useEffect, useState } from 'react'
import styles from './ThinkingBubble.module.css'

// AI service trả lời 1 lần, không báo tiến độ: các câu này đổi theo thời gian chờ
const STAGES = [
  { after: 0, text: 'Đang đọc câu hỏi' },
  { after: 1800, text: 'Đang tìm số liệu' },
  { after: 5000, text: 'Đang tổng hợp' },
  { after: 12000, text: 'Câu này cần thêm chút thời gian' },
]

export function ThinkingBubble() {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const timers = STAGES.slice(1).map(({ after }, index) =>
      window.setTimeout(() => setStage(index + 1), after),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  return (
    <div className={styles.thinking} role="status">
      <span className={styles.line}>
        <span key={stage} className={styles.text}>{STAGES[stage].text}</span>
        <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
      </span>
      <span className={styles.bars} aria-hidden="true"><i /><i /></span>
    </div>
  )
}
