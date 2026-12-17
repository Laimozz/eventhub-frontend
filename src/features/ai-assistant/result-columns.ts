import type { ResultCell, ResultRow } from './types/ai-assistant'

// Quy tắc rút gọn bảng kết quả của AI: bỏ cột thừa, viết số / tiền / ngày cho dễ đọc

/** Cột mã kỹ thuật, nhà tổ chức không cần xem: id, event_id, "ID sự kiện", "Mã sự kiện"... Giữ "Mã vé" */
const TECHNICAL_COLUMN = /^id$|_id$|^id\s|\sid$|^mã (sự kiện|khách|đơn|người dùng|loại vé)/i
const MONEY_UNIT = /\s*\((?:vnd|vnđ|đ|đồng)\)\s*$/i
const URL_VALUE = /^https?:\/\//i

// Ngày giờ dạng ISO từ AI service: "2026-11-13T15:00:00" hoặc "2026-11-13"
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

function isEmpty(value: ResultCell) {
  return value === null || value === ''
}

/** Các cột đáng hiện: bỏ cột mã, cột trống ở mọi dòng và cột chỉ chứa đường link */
export function usefulColumns(rows: ResultRow[], imageColumn: string) {
  if (rows.length === 0) return []
  const columns = Object.keys(rows[0])
  const useful = columns.filter((column) => {
    if (column === imageColumn) return rows.some((row) => !isEmpty(row[column]))
    if (TECHNICAL_COLUMN.test(column.trim())) return false
    const values = rows.map((row) => row[column]).filter((value) => !isEmpty(value))
    return values.length > 0 && !values.every((value) => URL_VALUE.test(String(value)))
  })
  // Hỏi đúng về mã (chỉ có cột mã) thì vẫn phải hiện
  return useful.some((column) => column !== imageColumn) ? useful : columns
}

/** "Doanh thu (VND)" -> "Doanh thu": đơn vị chuyển sang nằm cạnh con số */
export function columnLabel(column: string) {
  return column.replace(MONEY_UNIT, '')
}

export function formatCell(value: ResultCell, column: string) {
  if (value === null || value === '') return '—'
  if (typeof value === 'number') {
    return MONEY_UNIT.test(column) ? `${numberFormat.format(value)} ₫` : numberFormat.format(value)
  }
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  // Giờ trong kết quả đã là giờ Việt Nam (AI cộng 7 tiếng), chỉ đổi cách viết
  if (ISO_DATE_TIME.test(value)) return dateTimeFormat.format(new Date(value.slice(0, 19)))
  if (ISO_DATE.test(value)) return dateFormat.format(new Date(`${value}T00:00:00`))
  return value
}
