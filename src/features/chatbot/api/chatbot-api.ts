import { httpClient } from '../../../lib/http-client'

// Trợ lý chạy trên AI service (Gemini), gọi qua proxy /api/ai-service giống các API gợi ý:
// đường dẫn bắt đầu bằng /api nên trình duyệt gửi kèm cookie access_token, AI service tự đọc JWT.
const ASSISTANT = '/ai-service/assistant'

export interface Conversation {
  id: number
  title: string
  createdAt: string
  updatedAt: string
}

export interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface ChatSource { label: string; path: string }
export interface ConversationDetail { conversation: Conversation; messages: ChatMessage[] }
export interface ChatReply {
  conversation: Conversation
  userMessage: ChatMessage
  assistantMessage: ChatMessage
  sources: ChatSource[]
  contextAt: string
}

export async function loadChat(signal?: AbortSignal) {
  const [status, history] = await Promise.all([
    httpClient.get<{ available: boolean }>(`${ASSISTANT}/status`, { signal }),
    httpClient.get<Conversation[]>(`${ASSISTANT}/conversations`, { signal }),
  ])
  return { available: status.data.available, history: history.data }
}

export async function loadConversation(id: number, signal?: AbortSignal) {
  return (await httpClient.get<ConversationDetail>(`${ASSISTANT}/conversations/${id}`, { signal })).data
}

export async function sendChat(message: string, conversationId: number | null, signal?: AbortSignal) {
  return (await httpClient.post<ChatReply>(`${ASSISTANT}/chat`, { message, conversationId }, {
    // Gemini có thể mất tới 60 giây khi quá tải
    timeout: 100_000, signal,
  })).data
}

export async function deleteConversation(id: number, signal?: AbortSignal) {
  await httpClient.delete(`${ASSISTANT}/conversations/${id}`, { signal })
}
