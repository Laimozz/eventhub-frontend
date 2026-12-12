import { useState } from 'react'
import { Code } from 'lucide-react'
import type { AnswerDetail, ResultCell, ResultRow } from '../types/ai-assistant'
import styles from './AnswerResult.module.css'

interface AnswerResultProps {
  answer: AnswerDetail
}

// AI service trả tối đa 200 dòng. Chỉ hiện bớt để khung chat không quá dài
const VISIBLE_ROW_LIMIT = 50

/** Cột xếp hạng do AI thêm (ROW_NUMBER): card hiện thành huy hiệu "#1" thay vì 1 dòng số liệu */
const RANK_COLUMN = 'Hạng'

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

function formatCell(value: ResultCell) {
  if (value === null || value === '') return '—'
  if (typeof value === 'number') return numberFormat.format(value)
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  // Giờ trong kết quả đã là giờ Việt Nam (AI cộng 7 tiếng), chỉ đổi cách viết
  if (ISO_DATE_TIME.test(value)) return dateTimeFormat.format(new Date(value.slice(0, 19)))
  if (ISO_DATE.test(value)) return dateFormat.format(new Date(`${value}T00:00:00`))
  return value
}

/**
 * Kết quả 1 câu trả lời của AI. Không cần biết trước các cột (mỗi câu hỏi ra 1 kiểu dữ liệu),
 * chỉ làm theo cách hiện AI service gửi kèm:
 *   cards  - mỗi dòng 1 card: ảnh ở image_column, tên in đậm ở title_column, còn lại là số liệu
 *   number - 1 con số lớn (cột đầu), các cột còn lại hiện nhỏ bên dưới
 *   table  - bảng
 */
export function AnswerResult({ answer }: AnswerResultProps) {
  const [showSql, setShowSql] = useState(false)
  const rows = answer.rows
  const columns = rows.length > 0 ? Object.keys(rows[0]) : []
  const visibleRows = rows.slice(0, VISIBLE_ROW_LIMIT)

  let body
  if (rows.length === 0) {
    body = <p className={styles.empty}>Câu truy vấn không trả về dòng nào.</p>
  } else if (answer.view === 'cards') {
    body = (
      <ResultCards
        rows={visibleRows}
        columns={columns}
        titleColumn={answer.title_column}
        imageColumn={answer.image_column}
      />
    )
  } else if (answer.view === 'number') {
    body = <ResultNumber row={rows[0]} columns={columns} />
  } else {
    body = <ResultTable rows={visibleRows} columns={columns} imageColumn={answer.image_column} />
  }

  return (
    <div className={styles.wrapper}>
      {body}

      <div className={styles.footer}>
        <span>
          {rows.length > VISIBLE_ROW_LIMIT
            ? `Hiện ${VISIBLE_ROW_LIMIT} / ${rows.length} dòng`
            : `${rows.length} dòng`}
        </span>
        {answer.sql && (
          <button
            type="button"
            className={styles.sqlToggle}
            aria-expanded={showSql}
            onClick={() => setShowSql(!showSql)}
          >
            <Code size={14} />
            {showSql ? 'Ẩn SQL' : 'Xem SQL'}
          </button>
        )}
      </div>
      {showSql && <pre className={styles.sql}>{answer.sql}</pre>}
    </div>
  )
}

interface ResultCardsProps {
  rows: ResultRow[]
  columns: string[]
  titleColumn: string
  imageColumn: string
}

function ResultCards({ rows, columns, titleColumn, imageColumn }: ResultCardsProps) {
  const hasRank = columns.includes(RANK_COLUMN)
  // Các cột còn lại (không phải tên, ảnh, hạng) là số liệu của card
  const statColumns = columns.filter(
    (column) => column !== titleColumn && column !== imageColumn && !(hasRank && column === RANK_COLUMN),
  )

  return (
    <ul className={styles.cards}>
      {rows.map((row, index) => {
        const title = titleColumn ? String(row[titleColumn] ?? '') : ''
        return (
          <li key={index} className={styles.card}>
            {imageColumn && <CardImage url={row[imageColumn]} name={title} />}
            <div className={styles.cardBody}>
              <div className={styles.cardHead}>
                {hasRank && <span className={styles.rank}>#{formatCell(row[RANK_COLUMN])}</span>}
                {title && <strong className={styles.cardTitle}>{title}</strong>}
              </div>
              <dl className={styles.stats}>
                {statColumns.map((column) => (
                  <div key={column} className={styles.stat}>
                    <dt>{column}</dt>
                    <dd>{formatCell(row[column])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Ảnh của card. Không có ảnh / ảnh lỗi thì hiện chữ cái đầu của tên trên nền màu */
function CardImage({ url, name }: { url: ResultCell; name: string }) {
  const [broken, setBroken] = useState(false)
  if (typeof url === 'string' && url.startsWith('http') && !broken) {
    return (
      <img
        className={styles.cardImage}
        src={url}
        alt={name}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    )
  }
  // Tên Việt: chữ cái đầu của từ cuối ("Nguyễn Văn An" -> "A"), bỏ phần trong ngoặc
  const words = name.replace(/\(.*?\)/g, ' ').trim().split(/\s+/)
  const initial = words[words.length - 1]?.charAt(0).toUpperCase() || '?'
  return (
    <span className={`${styles.cardImage} ${styles.cardInitial}`} aria-hidden="true">
      {initial}
    </span>
  )
}

function ResultNumber({ row, columns }: { row: ResultRow; columns: string[] }) {
  const [mainColumn, ...otherColumns] = columns
  return (
    <div className={styles.number}>
      <span className={styles.numberLabel}>{mainColumn}</span>
      <strong className={styles.numberValue}>{formatCell(row[mainColumn])}</strong>
      {otherColumns.length > 0 && (
        <dl className={styles.numberOthers}>
          {otherColumns.map((column) => (
            <div key={column}>
              <dt>{column}</dt>
              <dd>{formatCell(row[column])}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

interface ResultTableProps {
  rows: ResultRow[]
  columns: string[]
  imageColumn: string
}

function ResultTable({ rows, columns, imageColumn }: ResultTableProps) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => {
                const value = row[column]
                if (column === imageColumn) {
                  return (
                    <td key={column}>
                      {typeof value === 'string' && value ? (
                        <img className={styles.tableImage} src={value} alt="" loading="lazy" />
                      ) : (
                        '—'
                      )}
                    </td>
                  )
                }
                return (
                  <td key={column} className={typeof value === 'number' ? styles.numberCell : undefined}>
                    {formatCell(value)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
