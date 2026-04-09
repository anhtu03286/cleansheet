// Core data types
export type CellValue = string | number | null

export type Row = Record<string, CellValue>

export type ColumnType = 'string' | 'number' | 'email' | 'phone' | 'date' | 'unknown'

export interface ColumnMeta {
  name: string
  type: ColumnType
  missingCount: number
  uniqueCount: number
  sampleValues: string[]
}

export interface AnalysisResult {
  rowCount: number
  columnCount: number
  duplicateCount: number
  totalMissingCells: number
  columns: ColumnMeta[]
}

// key = rowIndex, inner key = columnName, value = reason string
export type InvalidCellMap = Record<number, Record<string, string>>

export interface CleanChange {
  type: string
  description: string
  count: number
}

export interface CleanResult {
  cleanedHeaders: string[]
  cleanedRows: Row[]
  invalidCells: InvalidCellMap
  changes: CleanChange[]
}

export interface UploadResult {
  fileName: string
  fileType: 'csv' | 'xlsx'
  headers: string[]
  rows: Row[]
  totalRows: number
}

export interface AIReportRequest {
  analysisResult: AnalysisResult
  sampleRows: Row[]
  headers: string[]
  userPrompt: string
}

export interface AIReportResult {
  summary: string
  issues: string[]
  suggestions: string[]
}

export type AppTab = 'raw' | 'cleaned' | 'analysis' | 'ai-report'

export type LoadingKey = 'upload' | 'clean' | 'analyze' | 'ai-report'
