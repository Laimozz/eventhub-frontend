import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function admin(page: Page) {
  // All requests are fixtures; these tests never contact a backend/database.
  await page.route(url => url.pathname.startsWith('/api/'), route => route.fulfill({ status: 404, json: {} }))
  await page.route('**/api/auth/refresh', route => route.fulfill({ json: { id: 1, fullName: 'Admin', email: 'admin@example.invalid', role: 'ADMIN' } }))
  await page.route('**/api/notifications/unread-count', route => route.fulfill({ json: 0 }))
  await page.route('**/api/admin/statistics', route => route.fulfill({ json: {
    totalEvents: 0, totalUsers: 1, totalTicketsSold: 0, pendingBalance: 0, availableBalance: 0,
    withdrawalPendingBalance: 0, totalWithdrawn: 0, grossRevenue: 0, netRevenue: 0, totalRefunded: 0,
  } }))
  await page.route('**/api/admin/withdrawal-requests?**', route => route.fulfill({ json: { items: [], totalPages: 3, totalElements: 60, page: 2 } }))
  await page.route('**/api/admin/refund-events/8?**', route => route.fulfill({ json: { eventId: 8, eventName: 'Sự kiện đã hủy', cancelReason: 'Hủy', canRefund: true } }))
}

for (const [path, type, status, eventId] of [
  ['/admin/statistics', 'overview', '', ''],
  ['/admin/withdrawals?page=2&status=PENDING', 'withdrawals', 'PENDING', ''],
  ['/admin/refunds/8', 'refunds', '', '8'],
] as const) {
  test(`exports ${type} with date filters and the full matching dataset`, async ({ page }) => {
    await admin(page)
    let calls = 0
    await page.route(`**/api/admin/reports/${type}/export?**`, async route => {
      const params = new URL(route.request().url()).searchParams
      expect(route.request().method()).toBe('GET')
      expect(params.get('from')).toBe('2026-01-01')
      expect(params.get('to')).toBe('2026-01-31')
      expect(params.get('status') ?? '').toBe(status)
      expect(params.get('eventId') ?? '').toBe(eventId)
      expect(params.has('page')).toBe(false)
      calls++
      await new Promise(resolve => setTimeout(resolve, 250))
      await route.fulfill({ contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: Buffer.from([0x50, 0x4b, 3, 4]) })
    })
    await page.goto(path)
    await page.getByRole('button', { name: 'Xuất Excel', exact: true }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Xuất báo cáo Excel' })
    await dialog.getByLabel('Từ ngày').fill('2026-01-01')
    await dialog.getByLabel('Đến ngày').fill('2026-01-31')
    const download = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'Tải Excel', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Đang xuất…' })).toBeDisabled()
    expect((await download).suggestedFilename()).toBe(`eventhub-${type}-2026-01-01-2026-01-31.xlsx`)
    await expect(dialog.getByRole('status')).toHaveText('Đã tải báo cáo Excel.')
    expect(calls).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  })
}

test('empty results show the server message and let admin retry', async ({ page }) => {
  await admin(page)
  await page.route('**/api/admin/reports/withdrawals/export?**', route => route.fulfill({ status: 404, json: { code: 'REPORT_EMPTY', message: 'Không có dữ liệu phù hợp với bộ lọc' } }))
  await page.goto('/admin/withdrawals')
  await page.getByRole('button', { name: 'Xuất Excel', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Tải Excel', exact: true }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Không có dữ liệu phù hợp với bộ lọc')
  await expect(dialog.getByRole('button', { name: 'Tải Excel', exact: true })).toBeEnabled()
})

test('invalid range blocks export before sending a request', async ({ page }) => {
  await admin(page)
  await page.goto('/admin/statistics')
  await page.getByRole('button', { name: 'Xuất Excel', exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Từ ngày').fill('2020-01-01')
  await expect(dialog.getByRole('button', { name: 'Tải Excel', exact: true })).toBeDisabled()
  await expect(dialog.getByRole('alert')).toContainText('366 ngày')
  await dialog.getByRole('button', { name: 'Tháng trước' }).click()
  await expect(dialog.getByRole('button', { name: 'Tải Excel', exact: true })).toBeEnabled()
})
