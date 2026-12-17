import { CircleAlert, Sparkles } from 'lucide-react'
import type { ChatBubble } from '../types/ai-assistant'
import { useTypewriter } from '../hooks/useTypewriter'
import { AnswerResult } from './AnswerResult'
import { ThinkingBubble } from './ThinkingBubble'
import styles from './ChatMessage.module.css'

interface ChatMessageProps {
  message: ChatBubble
  /** Bấm 1 câu gợi ý thì gửi luôn. Không truyền = không hiện nút gợi ý (tin nhắn cũ) */
  onSuggestion?: (question: string) => void
  /** Đang chờ câu trả lời khác: khóa nút gợi ý */
  disabled?: boolean
}

/** Câu hỏi lại thì gợi ý chính là các lựa chọn trả lời: hiện đủ. Còn lại chỉ hiện 2 */
const MAX_SUGGESTIONS = 2

export function ChatMessage({ message, onSuggestion, disabled }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const { shownText, done } = useTypewriter(message.content, message.fresh === true)
  const { answer } = message
  const suggestionLimit = answer?.type === 'clarify' ? undefined : MAX_SUGGESTIONS
  const suggestions = onSuggestion && answer ? answer.suggestions.slice(0, suggestionLimit) : []

  if (isUser) {
    return (
      <div className={`${styles.row} ${styles.userRow}`}>
        <p className={`${styles.bubble} ${styles.userBubble}`}>{message.content}</p>
      </div>
    )
  }

  return (
    <div className={styles.row}>
      <span
        className={message.pending ? `${styles.avatar} ${styles.avatarBusy}` : styles.avatar}
        aria-hidden="true"
      >
        <Sparkles size={15} />
      </span>

      <div className={styles.content}>
        {message.pending ? (
          <ThinkingBubble />
        ) : (
          <p className={message.failed ? `${styles.bubble} ${styles.failedBubble}` : styles.bubble}>
            {message.failed && <CircleAlert size={15} className={styles.failedIcon} />}
            <span>
              {shownText}
              {!done && <span className={styles.caret} aria-hidden="true" />}
            </span>
          </p>
        )}

        {/* Câu chữ hiện xong mới tới số liệu và nút gợi ý */}
        {done && answer?.type === 'sql' && answer.rows.length > 0 && (
          <div className={message.fresh ? styles.reveal : undefined}>
            <AnswerResult answer={answer} />
          </div>
        )}

        {done && suggestions.length > 0 && (
          <div className={`${styles.suggestions} ${message.fresh ? styles.reveal : ''}`}>
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                className={styles.suggestion}
                disabled={disabled}
                onClick={() => onSuggestion?.(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
