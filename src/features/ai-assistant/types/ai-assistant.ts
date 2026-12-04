// Kiểu dữ liệu của chatbot AI cho nhà tổ chức (eventhub-ai, schemas/chat_schema.py).

/**
 * sql: đã chạy SQL, kết quả ở rows · clarify: AI hỏi lại cho rõ · refuse: từ chối
 * quota_exceeded: hết token tháng này · not_found: cuộc trò chuyện không tồn tại
 */
export type AnswerType = 'sql' | 'clarify' | 'refuse' | 'quota_exceeded' | 'not_found'

export type ResultCell = string | number | boolean | null
export type ResultRow = Record<string, ResultCell>

export interface ChatAnswer {
  conversation_id: number
  type: AnswerType
  message: string
  sql: string
  rows: ResultRow[]
}

export interface ServerMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface MessagePage {
  conversation_id: number
  /** Xếp cũ -> mới */
  message_list: ServerMessage[]
  has_more: boolean
}

export interface AssistantConversation {
  id: number
  title: string
  created_at: string
  updated_at: string
}

/** 1 tin nhắn trên màn hình: lấy từ lịch sử, hoặc vừa gửi trong phiên này (có kèm bảng kết quả) */
export interface ChatBubble {
  key: string
  /** id trên server, dùng để tải tin cũ hơn. Tin vừa gửi chưa có id */
  serverId?: number
  role: 'user' | 'assistant'
  content: string
  createdAt?: string
  /** Chỉ có với câu trả lời vừa nhận: lịch sử trên server chỉ lưu phần chữ */
  answer?: Pick<ChatAnswer, 'type' | 'sql' | 'rows'>
  pending?: boolean
  failed?: boolean
}
