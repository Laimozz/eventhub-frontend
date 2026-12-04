import { Bot, CircleAlert, User } from 'lucide-react'
import type { AnswerType, ChatBubble } from '../types/ai-assistant'
import { SqlResultTable } from './SqlResultTable'
import styles from './ChatMessage.module.css'

interface ChatMessageProps {
  message: ChatBubble
}

// Nhãn nhỏ cho các loại câu trả lời không phải bảng kết quả
const ANSWER_LABEL: Partial<Record<AnswerType, string>> = {
  clarify: 'Cần làm rõ',
  refuse: 'Từ chối',
  quota_exceeded: 'Hết token',
  not_found: 'Không tìm thấy',
}

export function ChatMessage({ message }: ChatMessageProps) {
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

        {message.answer?.type === 'sql' && (
          <SqlResultTable rows={message.answer.rows} sql={message.answer.sql} />
        )}
      </div>
    </div>
  )
}
