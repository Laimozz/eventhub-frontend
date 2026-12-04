import { useState } from 'react'
import { Code } from 'lucide-react'
import type { ResultCell, ResultRow } from '../types/ai-assistant'
import styles from './SqlResultTable.module.css'

interface SqlResultTableProps {
  rows: ResultRow[]
  sql: string
}

// AI service trả tối đa 200 dòng. Bảng chỉ hiện bớt để khung chat không quá dài
const VISIBLE_ROW_LIMIT = 50

function formatCell(value: ResultCell) {
  if (value === null) return '—'
  if (typeof value === 'number') return new Intl.NumberFormat('vi-VN').format(value)
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  return value
}

export function SqlResultTable({ rows, sql }: SqlResultTableProps) {
  const [showSql, setShowSql] = useState(false)
  const columns = rows.length > 0 ? Object.keys(rows[0]) : []
  const visibleRows = rows.slice(0, VISIBLE_ROW_LIMIT)

  return (
    <div className={styles.wrapper}>
      {rows.length > 0 ? (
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
              {visibleRows.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column} className={typeof row[column] === 'number' ? styles.number : undefined}>
                      {formatCell(row[column])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>Câu truy vấn không trả về dòng nào.</p>
      )}

      <div className={styles.footer}>
        <span>
          {rows.length > VISIBLE_ROW_LIMIT
            ? `Hiện ${VISIBLE_ROW_LIMIT} / ${rows.length} dòng`
            : `${rows.length} dòng`}
        </span>
        {sql && (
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
      {showSql && <pre className={styles.sql}>{sql}</pre>}
    </div>
  )
}
