import { httpClient } from '../../../lib/http-client'
import type { AssistantConversation, ChatAnswer, MessagePage } from '../types/ai-assistant'

// Gọi thẳng AI service qua proxy /api/ai-service (xem vite.config.ts).
// AI service đọc JWT trong cookie, chỉ nhận tài khoản có role ORGANIZER.
const CHAT_PREFIX = '/ai-service/chat'

// AI phải đọc câu hỏi rồi lấy số liệu: lâu hơn nhiều so với timeout mặc định 15 giây của httpClient
const CHAT_TIMEOUT_MS = 100_000

export async function askQuestion(question: string, conversationId: number, signal?: AbortSignal) {
  const response = await httpClient.post<ChatAnswer>(
    CHAT_PREFIX,
    { question, conversation_id: conversationId },
    { timeout: CHAT_TIMEOUT_MS, signal },
  )
  return response.data
}

export async function getConversations(signal?: AbortSignal) {
  const response = await httpClient.get<{ conversation_list: AssistantConversation[] }>(
    `${CHAT_PREFIX}/conversations`,
    { signal },
  )
  return response.data.conversation_list
}

/** beforeId = 0: trang mới nhất. Cuộn lên: beforeId = id tin cũ nhất đang hiện */
export async function getMessages(conversationId: number, beforeId = 0, signal?: AbortSignal) {
  const response = await httpClient.get<MessagePage>(`${CHAT_PREFIX}/${conversationId}/messages`, {
    params: { before_id: beforeId },
    signal,
  })
  return response.data
}

export async function getRemainingTokens(signal?: AbortSignal) {
  const response = await httpClient.get<{ remaining_tokens: number }>(`${CHAT_PREFIX}/quota`, {
    signal,
  })
  return response.data.remaining_tokens
}
