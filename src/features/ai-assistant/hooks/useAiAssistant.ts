import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../../lib/http-client'
import { askQuestion, getConversations, getMessages, getRemainingTokens } from '../api/ai-assistant-api'
import type { AssistantConversation, ChatBubble, ServerMessage } from '../types/ai-assistant'

/** Câu báo lỗi cho nhà tổ chức (AI service là server riêng, có thể đang tắt) */
export function assistantErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    if (cause.status === 403) return 'Chỉ tài khoản nhà tổ chức mới dùng được trợ lý AI.'
    if (cause.status === 401) return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'
    const detail = cause.data?.detail
    if (cause.status === 400 && typeof detail === 'string') return detail
  }
  return 'Không kết nối được trợ lý AI. Kiểm tra AI service (cổng 8000) đã bật chưa rồi thử lại.'
}

function toBubble(message: ServerMessage): ChatBubble {
  return {
    key: `server-${message.id}`,
    serverId: message.id,
    role: message.role,
    content: message.content,
    createdAt: message.created_at,
    answer: message.answer ?? undefined,
  }
}

let localKey = 0
function nextLocalKey() {
  localKey += 1
  return `local-${localKey}`
}

export function useAiAssistant() {
  const [conversations, setConversations] = useState<AssistantConversation[]>([])
  /** 0 = cuộc trò chuyện mới (chưa gửi câu nào) */
  const [activeId, setActiveId] = useState(0)
  const [messages, setMessages] = useState<ChatBubble[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [remainingTokens, setRemainingTokens] = useState<number | null>(null)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  // Bỏ kết quả của lần tải cũ khi user đã bấm sang cuộc trò chuyện khác
  const requestVersion = useRef(0)

  // Danh sách cuộc trò chuyện và số token còn lại (cột bên trái)
  const loadSidebar = useCallback((signal?: AbortSignal) => {
    return Promise.all([getConversations(signal), getRemainingTokens(signal)])
      .then(([list, tokens]) => {
        setConversations(list)
        setRemainingTokens(tokens)
      })
      .catch((cause: unknown) => {
        if (!signal?.aborted) setError(assistantErrorMessage(cause))
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadSidebar(controller.signal)
    return () => controller.abort()
  }, [loadSidebar])

  const refreshSidebar = useCallback(() => loadSidebar(), [loadSidebar])

  const selectConversation = useCallback(async (conversationId: number) => {
    const version = ++requestVersion.current
    setActiveId(conversationId)
    setMessages([])
    setHasMore(false)
    setError('')
    setLoadingMessages(true)
    try {
      const page = await getMessages(conversationId)
      if (version !== requestVersion.current) return
      setMessages(page.message_list.map(toBubble))
      setHasMore(page.has_more)
    } catch (cause) {
      if (version === requestVersion.current) setError(assistantErrorMessage(cause))
    } finally {
      if (version === requestVersion.current) setLoadingMessages(false)
    }
  }, [])

  const startNewConversation = useCallback(() => {
    requestVersion.current++
    setActiveId(0)
    setMessages([])
    setHasMore(false)
    setError('')
    setLoadingMessages(false)
  }, [])

  const loadOlderMessages = useCallback(async () => {
    const oldest = messages.find((message) => message.serverId !== undefined)
    if (!activeId || !oldest?.serverId || loadingOlder) return
    const version = requestVersion.current
    setLoadingOlder(true)
    try {
      const page = await getMessages(activeId, oldest.serverId)
      if (version !== requestVersion.current) return
      setMessages((current) => [...page.message_list.map(toBubble), ...current])
      setHasMore(page.has_more)
    } catch (cause) {
      if (version === requestVersion.current) setError(assistantErrorMessage(cause))
    } finally {
      setLoadingOlder(false)
    }
  }, [activeId, loadingOlder, messages])

  const sendQuestion = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim()
      if (!question || sending) return
      const version = requestVersion.current
      const pendingKey = nextLocalKey()
      setError('')
      setSending(true)
      setMessages((current) => [
        ...current,
        { key: nextLocalKey(), role: 'user', content: question },
        { key: pendingKey, role: 'assistant', content: '', pending: true },
      ])
      try {
        const { conversation_id: conversationId, message: answerText, ...answerDetail } =
          await askQuestion(question, activeId)
        if (version !== requestVersion.current) return
        setMessages((current) =>
          current.map((message) =>
            message.key === pendingKey
              ? {
                  key: pendingKey,
                  role: 'assistant',
                  content: answerText,
                  answer: answerDetail,
                }
              : message,
          ),
        )
        if (activeId === 0 && conversationId > 0) setActiveId(conversationId)
        // Cuộc trò chuyện mới / vừa cập nhật nhảy lên đầu danh sách, số token còn lại giảm
        void refreshSidebar()
      } catch (cause) {
        if (version !== requestVersion.current) return
        setMessages((current) =>
          current.map((message) =>
            message.key === pendingKey
              ? { ...message, pending: false, failed: true, content: assistantErrorMessage(cause) }
              : message,
          ),
        )
      } finally {
        setSending(false)
      }
    },
    [activeId, refreshSidebar, sending],
  )

  return {
    conversations,
    activeId,
    messages,
    hasMore,
    remainingTokens,
    loadingMessages,
    loadingOlder,
    sending,
    error,
    selectConversation,
    startNewConversation,
    loadOlderMessages,
    sendQuestion,
  }
}
