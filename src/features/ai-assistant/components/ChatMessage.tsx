import { Bot, CircleAlert, CornerDownRight, User } from 'lucide-react'
import type { AnswerType, ChatBubble } from '../types/ai-assistant'
import { AnswerResult } from './AnswerResult'
import styles from './ChatMessage.module.css'

interface ChatMessageProps {
  message: ChatBubble
  /** Bấm 1 câu gợi ý thì gửi luôn. Không truyền = không hiện nút gợi ý (tin nhắn cũ) */
  onSuggestion?: (question: string) => void
  /** Đang chờ câu trả lời khác: khóa nút gợi ý */
  disabled?: boolean
}

// Nhãn nhỏ cho các loại câu trả lời không phải bảng kết quả
const ANSWER_LABEL: Partial<Record<AnswerType, string>> = {
  clarify: 'Cần làm rõ',
  refuse: 'Từ chối',
  quota_exceeded: 'Hết token',
  not_found: 'Không tìm thấy',
}

export function ChatMessage({ message, onSuggestion, disabled }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const answerLabel = message.answer ? ANSWER_LABEL[message.answer.type] : undefined

  return (
    <div className={isUser ? `${styles.row} ${styles.userRow}` : styles.row}>
      <span className={isUser ? `${styles.avatar} ${styles.userAvatar}` : styles.avatar} aria-hidden="true">
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </span>

      <div className={styles.content}>
        {message.pending ? (
          <div className={styles.bubble} aria-live="polite">
            <span className={styles.typing} aria-label="Trợ lý đang trả lời">
              <span />
              <span />
              <span />
            </span>
          </div>
        ) : (
          <div
            className={[
              styles.bubble,
              isUser ? styles.userBubble : '',
              message.failed ? styles.failedBubble : '',
            ].join(' ')}
          >
            {message.failed && <CircleAlert size={15} className={styles.failedIcon} />}
            {answerLabel && <span className={styles.label}>{answerLabel}</span>}
            <p className={styles.text}>{message.content}</p>
          </div>
        )}

        {message.answer?.type === 'sql' && <AnswerResult answer={message.answer} />}

        {message.answer?.follow_up && (
          <p className={styles.followUp}>
            <CornerDownRight size={15} aria-hidden="true" />
            {message.answer.follow_up}
          </p>
        )}

        {onSuggestion && message.answer && message.answer.suggestions.length > 0 && (
          <div className={styles.suggestions}>
            {message.answer.suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                className={styles.suggestion}
                disabled={disabled}
                onClick={() => onSuggestion(suggestion)}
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
