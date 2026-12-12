// Kiểu dữ liệu của chatbot AI cho nhà tổ chức (eventhub-ai, schemas/chat_schema.py).

/**
 * sql: đã chạy SQL, kết quả ở rows · clarify: AI hỏi lại cho rõ · refuse: từ chối
 * quota_exceeded: hết token tháng này · not_found: cuộc trò chuyện không tồn tại
 */
export type AnswerType = 'sql' | 'clarify' | 'refuse' | 'quota_exceeded' | 'not_found'

export type ResultCell = string | number | boolean | null
export type ResultRow = Record<string, ResultCell>

/**
 * Cách hiện kết quả (AI chọn, AI service kiểm tra lại):
 * cards: mỗi dòng 1 card (ảnh + tên in đậm) · number: 1 con số lớn · table: bảng · none: không có kết quả
 */
export type AnswerView = 'cards' | 'number' | 'table' | 'none'

/** Phần đi kèm câu trả lời: SQL, kết quả và cách hiện. Có cả ở câu vừa hỏi lẫn tin nhắn cũ */
export interface AnswerDetail {
  type: AnswerType
  sql: string
  rows: ResultRow[]
  view: AnswerView
  /** Cột chứa tên riêng (in đậm), "" nếu không có */
  title_column: string
  /** Cột chứa link ảnh, "" nếu không có */
  image_column: string
  /** Câu AI hỏi tiếp, ví dụ "Bạn có muốn xem thêm 5 khách tiếp theo không?" */
  follow_up: string
  /** Câu gợi ý, bấm là gửi luôn */
  suggestions: string[]
}

export interface ChatAnswer extends AnswerDetail {
  conversation_id: number
  message: string
}

export interface ServerMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  created_at: string
  /** Câu trả lời của AI: SQL và bảng kết quả đã lưu lúc hỏi (tin nhắn cũ chỉ có chữ thì null) */
  answer?: AnswerDetail | null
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
  /** SQL và bảng kết quả của câu trả lời (vừa nhận, hoặc lấy lại từ lịch sử) */
  answer?: AnswerDetail
  pending?: boolean
  failed?: boolean
}
