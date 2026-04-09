import { Row } from '@/types'

/**
 * Convert rows to RFC 4180 compliant CSV string.
 */
function rowsToCsv(headers: string[], rows: Row[]): string {
  const escape = (val: unknown): string => {
    if (val === null || val === undefined) return ''
    const str = String(val)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const lines = [
    headers.map(escape).join(','),
    ...rows.map(row => headers.map(h => escape(row[h])).join(',')),
  ]
  return lines.join('\n')
}

/**
 * Trigger a CSV file download in the browser.
 * Uses the Blob API — no server round-trip needed.
 */
export function downloadCsv(headers: string[], rows: Row[], fileName: string): void {
  const csv = rowsToCsv(headers, rows)
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.replace(/\.(xlsx|xls|csv)$/i, '') + '_cleaned.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
