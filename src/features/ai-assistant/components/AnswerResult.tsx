import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { AnswerDetail, ResultCell, ResultRow } from '../types/ai-assistant'
import { columnLabel, formatCell, usefulColumns } from '../result-columns'
import styles from './AnswerResult.module.css'

interface AnswerResultProps {
  answer: AnswerDetail
}

/** Số dòng hiện lúc đầu, phần còn lại nằm sau nút "Xem thêm" */
const CARD_PREVIEW = 5
const TABLE_PREVIEW = 8
/** Mỗi card chỉ hiện 2 số liệu đầu (AI xếp cột quan trọng trước), mở rộng mới hiện hết */
const CARD_STATS = 2

/** Cột xếp hạng do AI thêm (ROW_NUMBER): card hiện thành huy hiệu "1" thay vì 1 dòng số liệu */
const RANK_COLUMN = 'Hạng'

/**
 * Kết quả 1 câu trả lời của AI. Không cần biết trước các cột (mỗi câu hỏi ra 1 kiểu dữ liệu),
 * chỉ làm theo cách hiện AI service gửi kèm:
 *   cards  - mỗi dòng 1 card: ảnh ở image_column, tên in đậm ở title_column, còn lại là số liệu
 *   number - 1 con số lớn (cột đầu), các cột còn lại hiện nhỏ bên dưới
 *   table  - bảng
 */
export function AnswerResult({ answer }: AnswerResultProps) {
  const [expanded, setExpanded] = useState(false)
  const { rows } = answer
  const columns = usefulColumns(rows, answer.image_column)
  // Cột ảnh trống ở mọi dòng đã bị bỏ: không dành chỗ cho ảnh nữa
  const imageColumn = columns.includes(answer.image_column) ? answer.image_column : ''

  if (answer.view === 'number') {
    return (
      <div className={styles.wrapper}>
        <ResultNumber row={rows[0]} columns={columns} />
      </div>
    )
  }

  const isCards = answer.view === 'cards'
  const preview = isCards ? CARD_PREVIEW : TABLE_PREVIEW
  const visibleRows = expanded ? rows : rows.slice(0, preview)
  const statColumns = columns.filter(
    (column) => column !== answer.title_column && column !== imageColumn && column !== RANK_COLUMN,
  )
  const hiddenRows = rows.length - preview
  const canExpand = hiddenRows > 0 || (isCards && statColumns.length > CARD_STATS)

  return (
    <div className={styles.wrapper}>
      {isCards ? (
        <ResultCards
          rows={visibleRows}
          statColumns={expanded ? statColumns : statColumns.slice(0, CARD_STATS)}
          hasRank={columns.includes(RANK_COLUMN)}
          titleColumn={answer.title_column}
          imageColumn={imageColumn}
        />
      ) : (
        <ResultTable rows={visibleRows} columns={columns} imageColumn={imageColumn} />
      )}

      {canExpand && (
        <button
          type="button"
          className={styles.more}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Thu gọn' : hiddenRows > 0 ? `Xem thêm ${hiddenRows} dòng` : 'Xem chi tiết'}
          <ChevronDown size={15} className={expanded ? styles.moreOpen : undefined} />
        </button>
      )}
    </div>
  )
}

interface ResultCardsProps {
  rows: ResultRow[]
  statColumns: string[]
  hasRank: boolean
  titleColumn: string
  imageColumn: string
}

function ResultCards({ rows, statColumns, hasRank, titleColumn, imageColumn }: ResultCardsProps) {
  return (
    <ul className={styles.cards}>
      {rows.map((row, index) => {
        const title = titleColumn ? String(row[titleColumn] ?? '') : ''
        return (
          <li key={index} className={styles.card}>
            {hasRank && <span className={styles.rank}>{formatCell(row[RANK_COLUMN], RANK_COLUMN)}</span>}
            {imageColumn && <CardImage url={row[imageColumn]} name={title} />}
            {title && <strong className={styles.cardTitle} title={title}>{title}</strong>}
            <dl className={styles.stats}>
              {statColumns.map((column) => (
                <div key={column} className={styles.stat}>
                  <dt>{columnLabel(column)}</dt>
                  <dd>{formatCell(row[column], column)}</dd>
                </div>
              ))}
            </dl>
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
      <span className={styles.numberLabel}>{columnLabel(mainColumn)}</span>
      <strong className={styles.numberValue}>{formatCell(row[mainColumn], mainColumn)}</strong>
      {otherColumns.length > 0 && (
        <dl className={styles.numberOthers}>
          {otherColumns.map((column) => (
            <div key={column}>
              <dt>{columnLabel(column)}</dt>
              <dd>{formatCell(row[column], column)}</dd>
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
              <th key={column} scope="col">{columnLabel(column)}</th>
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
                    {formatCell(value, column)}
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
