import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { ApiError, httpClient } from '../../../lib/http-client'
import { Dialog } from './AdminComponents'
import styles from './ReportExport.module.css'

type ReportType = 'overview' | 'withdrawals' | 'refunds'
const labels: Record<string, string> = {
  PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Bị từ chối', CANCELLED: 'Đã hủy',
  NOT_CREATED: 'Chưa tạo khoản hoàn', WAITING: 'Chờ hoàn', QUEUED: 'Đã xếp hàng', PROCESSING: 'Đang hoàn',
  COMPLETED: 'Đã hoàn', FAILED: 'Thất bại', RECONCILIATION: 'Cần đối soát',
}
const states = {
  overview: [], withdrawals: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
  refunds: ['NOT_CREATED', 'WAITING', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'RECONCILIATION'],
}
function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) }

export function ReportExport({ type, status = '', eventId }: { type: ReportType; status?: string; eventId?: number }) {
  const [open, setOpen] = useState(false)
  return <><button type="button" onClick={() => setOpen(true)}><Download size={16} /> Xuất Excel</button>
    {open && <ExportDialog type={type} initialStatus={status} eventId={eventId} close={() => setOpen(false)} />}</>
}

function ExportDialog({ type, initialStatus, eventId, close }: { type: ReportType; initialStatus: string; eventId?: number; close: () => void }) {
  const maxDate = today()
  const [from, setFrom] = useState(`${maxDate.slice(0, 7)}-01`)
  const [to, setTo] = useState(maxDate)
  const [status, setStatus] = useState(initialStatus)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const sending = useRef(false)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  function preset(previous: boolean) {
    const date = new Date(`${maxDate}T12:00:00Z`)
    if (previous) date.setUTCDate(0)
    const end = date.toISOString().slice(0, 10)
    setFrom(`${end.slice(0, 7)}-01`); setTo(end)
  }
  const days = (Date.parse(to) - Date.parse(from)) / 86400000
  const valid = Boolean(from && to && days >= 0 && days <= 365 && to <= maxDate)
  async function download() {
    if (sending.current || !valid) return
    sending.current = true; setBusy(true); setError(''); setNotice('')
    controller.current = new AbortController()
    try {
      const response = await httpClient.get<Blob>(`/admin/reports/${type}/export`, {
        params: { from, to, ...(status ? { status } : {}), ...(eventId ? { eventId } : {}) },
        responseType: 'blob', timeout: 120_000, signal: controller.current.signal,
      })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url; link.download = `eventhub-${type}-${from}-${to}.xlsx`
      document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('Đã tải báo cáo Excel.')
    } catch (cause) {
      if (controller.current?.signal.aborted) return
      let message = 'Không thể xuất báo cáo. Vui lòng thử lại.'
      if (cause instanceof ApiError) {
        if (cause.status === 401) message = 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
        else if (cause.status === 403) message = 'Bạn không có quyền xuất báo cáo.'
        else if (cause.data instanceof Blob) {
          try { message = JSON.parse(await cause.data.text()).message || message } catch { /* Keep fallback. */ }
        }
      }
      setError(message)
    } finally { sending.current = false; setBusy(false) }
  }
  return <Dialog title="Xuất báo cáo Excel" busy={busy} close={close}>
    <form className={styles.form} onSubmit={e => { e.preventDefault(); void download() }}>
      <p>{type === 'overview' ? 'Báo cáo tổng quan gồm 5 sheet.' : type === 'withdrawals' ? 'Báo cáo yêu cầu rút tiền.' : 'Đối soát hoàn tiền của các sự kiện đã hủy.'}{eventId && ` Sự kiện #${eventId}.`}</p>
      <div className={styles.presets}><button type="button" disabled={busy} onClick={() => preset(false)}>Tháng này</button><button type="button" disabled={busy} onClick={() => preset(true)}>Tháng trước</button></div>
      <div className={styles.dates}>
        <label>Từ ngày<input type="date" required value={from} max={to || maxDate} disabled={busy} onChange={e => setFrom(e.target.value)} /></label>
        <label>Đến ngày<input type="date" required value={to} min={from} max={maxDate} disabled={busy} onChange={e => setTo(e.target.value)} /></label>
      </div>
      {type !== 'overview' && <label>Trạng thái<select value={status} disabled={busy} onChange={e => setStatus(e.target.value)}><option value="">Tất cả</option>{states[type].map(s => <option key={s} value={s}>{labels[s]}</option>)}</select></label>}
      <p className={styles.hint}>Xuất toàn bộ kết quả khớp bộ lọc, tối đa 50.000 dòng mỗi sheet và 366 ngày. Ngày tính theo GMT+7.</p>
      <p className={styles.hint}>{type === 'withdrawals' ? 'Lọc theo ngày yêu cầu. Số tài khoản được che bớt.' : type === 'refunds' ? 'Lọc theo ngày thanh toán; trạng thái hoàn tại thời điểm xuất, gồm cả khoản chưa tạo hồ sơ hoàn.' : 'Thanh toán và hoàn tiền theo ngày phát sinh. Số dư ví, số lượng và trạng thái sự kiện là số hiện tại; phí là phí chưa đảo của thanh toán trong kỳ.'}</p>
      {!valid && <p role="alert">Chọn khoảng ngày hợp lệ, tối đa 366 ngày.</p>}
      {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
      <div className={styles.actions}><button type="button" disabled={busy} onClick={close}>Đóng</button><button type="submit" disabled={busy || !valid}>{busy ? 'Đang xuất…' : 'Tải Excel'}</button></div>
    </form>
  </Dialog>
}
