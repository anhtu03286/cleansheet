import { Row, AnalysisResult, ColumnMeta } from '@/types'
import { detectColumnType } from './detectColumnType'

/**
 * Analyze a dataset and return statistics:
 * - Row/column counts
 * - Duplicate row count
 * - Per-column: type, missing count, unique count, sample values
 */
export function analyzeData(headers: string[], rows: Row[]): AnalysisResult {
  // Count duplicate rows
  const seen = new Set<string>()
  let duplicateCount = 0
  for (const row of rows) {
    const key = JSON.stringify(row)
    if (seen.has(key)) duplicateCount++
    else seen.add(key)
  }

  let totalMissingCells = 0

  const columns: ColumnMeta[] = headers.map(col => {
    const values = rows.map(r => r[col])
    const nonEmpty = values.filter(v => v !== null && v !== undefined && v !== '')
    const missing = values.length - nonEmpty.length
    totalMissingCells += missing

    const uniqueSet = new Set(nonEmpty.map(v => String(v)))
    const type = detectColumnType(values)

    // Up to 5 sample non-empty values
    const sampleValues = nonEmpty
      .slice(0, 5)
      .map(v => String(v))

    return {
      name: col,
      type,
      missingCount: missing,
      uniqueCount: uniqueSet.size,
      sampleValues,
    }
  })

  return {
    rowCount: rows.length,
    columnCount: headers.length,
    duplicateCount,
    totalMissingCells,
    columns,
  }
}
