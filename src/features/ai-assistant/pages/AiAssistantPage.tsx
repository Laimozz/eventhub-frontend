import { useEffect, useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { useAiAssistant } from '../hooks/useAiAssistant'
import { ConversationSidebar } from '../components/ConversationSidebar'
import { ChatMessage } from '../components/ChatMessage'
import { ChatComposer } from '../components/ChatComposer'
import styles from './AiAssistantPage.module.css'

// Câu hỏi mẫu cho cuộc trò chuyện mới (bấm là gửi luôn)
const SAMPLE_QUESTIONS = [
  'Doanh thu tháng này',
  'Sự kiện bán chạy nhất',
  'Đơn đang chờ thanh toán',
  'Vé đã bán theo loại vé',
]

export function AiAssistantPage() {
  const assistant = useAiAssistant()
  const messagesRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  /** Đang ở cuối khung chat thì bám theo nội dung mới. Kéo lên đọc tin cũ thì thôi */
  const stickToBottom = useRef(true)
  const lastMessageKey = assistant.messages[assistant.messages.length - 1]?.key
  const hasMessages = assistant.messages.length > 0

  // Câu trả lời dài dần ra (gõ chữ, rồi tới số liệu): mỗi lần cao thêm là cuộn theo
  useEffect(() => {
    if (!contentRef.current || !hasMessages) return
    const observer = new ResizeObserver(() => {
      if (stickToBottom.current) bottomRef.current?.scrollIntoView({ block: 'nearest' })
    })
    observer.observe(contentRef.current)
    return () => observer.disconnect()
  }, [hasMessages])

  function handleScroll() {
    const box = messagesRef.current
    if (box) stickToBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80
  }

  function send(question: string) {
    stickToBottom.current = true
    void assistant.sendQuestion(question)
  }

  function openConversation(id: number) {
    stickToBottom.current = true
    void assistant.selectConversation(id)
  }

  function loadOlder() {
    stickToBottom.current = false
    void assistant.loadOlderMessages()
  }

  const isEmpty = assistant.messages.length === 0 && !assistant.loadingMessages

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Trợ lý dữ liệu AI</h1>
      </header>

      <div className={styles.layout}>
        <ConversationSidebar
          conversations={assistant.conversations}
          activeId={assistant.activeId}
          remainingTokens={assistant.remainingTokens}
          onSelect={openConversation}
          onNew={assistant.startNewConversation}
        />

        <section className={styles.chat} aria-label="Khung trò chuyện">
          <div ref={messagesRef} className={styles.messages} onScroll={handleScroll}>
            <div ref={contentRef} className={styles.messageList}>
              {assistant.hasMore && (
                <button
                  type="button"
                  className={styles.loadOlder}
                  onClick={loadOlder}
                  disabled={assistant.loadingOlder}
                >
                  {assistant.loadingOlder ? 'Đang tải…' : 'Xem tin nhắn cũ hơn'}
                </button>
              )}

              {assistant.loadingMessages && <p className={styles.status}>Đang tải tin nhắn…</p>}

              {isEmpty && (
                <div className={styles.welcome}>
                  <span className={styles.welcomeIcon}>
                    <Sparkles size={26} />
                  </span>
                  <h2>Bạn muốn xem số liệu nào?</h2>
                  <div className={styles.samples}>
                    {SAMPLE_QUESTIONS.map((question) => (
                      <button
                        type="button"
                        key={question}
                        className={styles.sample}
                        disabled={assistant.sending}
                        onClick={() => send(question)}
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
                  onSuggestion={message.key === lastMessageKey ? send : undefined}
                  disabled={assistant.sending}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          </div>

          {assistant.error && (
            <p role="alert" className={styles.error}>{assistant.error}</p>
          )}

          <ChatComposer
            onSend={send}
            disabled={assistant.sending}
          />
        </section>
      </div>
    </div>
  )
}
