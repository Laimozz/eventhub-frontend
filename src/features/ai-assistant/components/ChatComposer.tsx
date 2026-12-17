import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { SendHorizontal } from 'lucide-react'
import styles from './ChatComposer.module.css'

interface ChatComposerProps {
  onSend: (question: string) => void
  disabled: boolean
}

// Giống CHAT_MAX_QUESTION_LENGTH của AI service
const MAX_QUESTION_LENGTH = 500
/** Chỉ hiện bộ đếm khi sắp hết chỗ */
const COUNTER_FROM = 400

export function ChatComposer({ onSend, disabled }: ChatComposerProps) {
  const [question, setQuestion] = useState('')
  const canSend = !disabled && question.trim().length > 0

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!canSend) return
    onSend(question)
    setQuestion('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter để gửi, Shift + Enter để xuống dòng
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form className={styles.composer} onSubmit={submit}>
      <textarea
        className={styles.input}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={MAX_QUESTION_LENGTH}
        rows={1}
        placeholder="Hỏi về doanh thu, vé, sự kiện…"
        aria-label="Câu hỏi cho trợ lý AI"
      />
      <div className={styles.actions}>
        {question.length >= COUNTER_FROM && (
          <span className={styles.counter}>{question.length}/{MAX_QUESTION_LENGTH}</span>
        )}
        <button type="submit" className={styles.send} disabled={!canSend} aria-label="Gửi câu hỏi">
          <SendHorizontal size={18} />
        </button>
      </div>
    </form>
  )
}
