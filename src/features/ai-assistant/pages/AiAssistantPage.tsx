import { useEffect, useRef } from 'react'
import { Bot, Sparkles } from 'lucide-react'
import { useAiAssistant } from '../hooks/useAiAssistant'
import { ConversationSidebar } from '../components/ConversationSidebar'
import { ChatMessage } from '../components/ChatMessage'
import { ChatComposer } from '../components/ChatComposer'
import styles from './AiAssistantPage.module.css'

// Câu hỏi mẫu cho cuộc trò chuyện mới (bấm là gửi luôn)
const SAMPLE_QUESTIONS = [
  'Tổng doanh thu của tôi trong tháng này là bao nhiêu?',
  'Sự kiện nào của tôi bán được nhiều vé nhất?',
  'Có bao nhiêu booking đang chờ thanh toán?',
  'Số vé đã bán theo từng loại vé của sự kiện gần nhất',
]

export function AiAssistantPage() {
  const assistant = useAiAssistant()
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastMessageKey = assistant.messages[assistant.messages.length - 1]?.key

  // Có tin nhắn mới ở cuối thì cuộn xuống (tải tin cũ ở đầu thì không cuộn)
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [lastMessageKey])

  const isEmpty = assistant.messages.length === 0 && !assistant.loadingMessages

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            Trợ lý dữ liệu AI
            <span className={styles.badge}>
              <Sparkles size={13} />
              Beta
            </span>
          </h1>
          <p className={styles.subtitle}>
            Hỏi bằng tiếng Việt về sự kiện, vé và doanh thu của bạn. AI tự viết câu truy vấn và chỉ
            đọc được dữ liệu của chính bạn.
          </p>
        </div>
      </header>

      <div className={styles.layout}>
        <ConversationSidebar
          conversations={assistant.conversations}
          activeId={assistant.activeId}
          remainingTokens={assistant.remainingTokens}
          onSelect={(id) => void assistant.selectConversation(id)}
          onNew={assistant.startNewConversation}
        />

        <section className={styles.chat} aria-label="Khung trò chuyện">
          <div className={styles.messages}>
            {assistant.hasMore && (
              <button
                type="button"
                className={styles.loadOlder}
                onClick={() => void assistant.loadOlderMessages()}
                disabled={assistant.loadingOlder}
              >
                {assistant.loadingOlder ? 'Đang tải…' : 'Xem tin nhắn cũ hơn'}
              </button>
            )}

            {assistant.loadingMessages && <p className={styles.status}>Đang tải tin nhắn…</p>}

            {isEmpty && (
              <div className={styles.welcome}>
                <span className={styles.welcomeIcon}>
                  <Bot size={30} />
                </span>
                <h2>Bạn muốn biết gì về sự kiện của mình?</h2>
                <div className={styles.samples}>
                  {SAMPLE_QUESTIONS.map((question) => (
                    <button
                      type="button"
                      key={question}
                      className={styles.sample}
                      disabled={assistant.sending}
                      onClick={() => void assistant.sendQuestion(question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {assistant.messages.map((message) => (
              <ChatMessage
                key={message.key}
                message={message}
                // Chỉ câu trả lời mới nhất có nút gợi ý (câu cũ đã qua rồi)
                onSuggestion={
                  message.key === lastMessageKey
                    ? (question) => void assistant.sendQuestion(question)
                    : undefined
                }
                disabled={assistant.sending}
              />
            ))}
            <div ref={bottomRef} />
          </div>

          {assistant.error && (
            <p role="alert" className={styles.error}>{assistant.error}</p>
          )}

          <ChatComposer
            onSend={(question) => void assistant.sendQuestion(question)}
            disabled={assistant.sending}
          />
        </section>
      </div>
    </div>
  )
}
