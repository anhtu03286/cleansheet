'use client'

import { useState } from 'react'
import DropZone from './DropZone'
import DataTable from './DataTable'
import AnalysisPanel from './AnalysisPanel'
import AIReportPanel from './AIReportPanel'
import { downloadCsv } from '@/lib/exportCsv'
import {
  Row, AppTab, InvalidCellMap,
  UploadResult, CleanResult, AnalysisResult, AIReportResult,
} from '@/types'

interface AppData {
  fileName: string
  rawHeaders: string[]
  rawRows: Row[]
  cleanedHeaders: string[]
  cleanedRows: Row[]
  invalidCells: InvalidCellMap
  changes: { type: string; description: string; count: number }[]
  analysis: AnalysisResult
}

const TABS: { id: AppTab; label: string }[] = [
  { id: 'raw', label: 'Raw Data' },
  { id: 'cleaned', label: 'Cleaned Data' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'ai-report', label: 'AI Report' },
]

export default function MainApp() {
  const [data, setData] = useState<AppData | null>(null)
  const [aiReport, setAiReport] = useState<AIReportResult | null>(null)
  const [activeTab, setActiveTab] = useState<AppTab>('raw')
  const [loading, setLoading] = useState<Partial<Record<string, boolean>>>({})
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    setAiReport(null)
    setData(null)
    setActiveTab('raw')

    // Step 1: Upload & parse
    setLoading({ upload: true })
    let uploadResult: UploadResult
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Upload failed')
      uploadResult = json as UploadResult
    } catch (e) {
      setError((e as Error).message)
      setLoading({})
      return
    }

    // Step 2: Clean
    setLoading({ clean: true })
    let cleanResult: CleanResult
    try {
      const res = await fetch('/api/clean', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headers: uploadResult.headers, rows: uploadResult.rows }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Clean failed')
      cleanResult = json as CleanResult
    } catch (e) {
      setError((e as Error).message)
      setLoading({})
      return
    }

    // Step 3: Analyze (on cleaned data)
    setLoading({ analyze: true })
    let analysisResult: AnalysisResult
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headers: cleanResult.cleanedHeaders, rows: cleanResult.cleanedRows }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Analysis failed')
      analysisResult = json as AnalysisResult
    } catch (e) {
      setError((e as Error).message)
      setLoading({})
      return
    }

    setData({
      fileName: uploadResult.fileName,
      rawHeaders: uploadResult.headers,
      rawRows: uploadResult.rows,
      cleanedHeaders: cleanResult.cleanedHeaders,
      cleanedRows: cleanResult.cleanedRows,
      invalidCells: cleanResult.invalidCells,
      changes: cleanResult.changes,
      analysis: analysisResult,
    })
    setLoading({})
    setActiveTab('cleaned')
  }

  async function handleGenerateReport(prompt: string) {
    if (!data) return
    setLoading({ 'ai-report': true })
    setAiReport(null)
    setError(null)

    try {
      const res = await fetch('/api/ai-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headers: data.cleanedHeaders,
          sampleRows: data.cleanedRows.slice(0, 20),
          analysisResult: data.analysis,
          userPrompt: prompt,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'AI report failed')
      setAiReport(json as AIReportResult)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading({})
    }
  }

  const isAnyLoading = Object.values(loading).some(Boolean)
  const currentLoadingLabel = loading.upload
    ? 'Parsing file...'
    : loading.clean
      ? 'Cleaning data...'
      : loading.analyze
        ? 'Analyzing...'
        : loading['ai-report']
          ? 'Generating AI report...'
          : null

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10m0-10a2 2 0 012-2h2a2 2 0 012 2v10a2 2 0 01-2 2h-2a2 2 0 01-2-2" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">CleanSheet AI</h1>
            <p className="text-xs text-slate-500 leading-none">Upload, clean & analyze your data</p>
          </div>
          {data && (
            <div className="ml-auto flex items-center gap-2 text-xs text-slate-500 bg-slate-100 rounded-lg px-3 py-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {data.fileName}
              <button
                onClick={() => { setData(null); setAiReport(null); setError(null) }}
                className="ml-1 text-slate-400 hover:text-red-500 transition-colors"
                title="Remove file"
              >
                &#x2715;
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Error banner */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            <svg className="w-5 h-5 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <span className="font-semibold">Error: </span>{error}
            </div>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">&#x2715;</button>
          </div>
        )}

        {/* Upload zone */}
        {!data && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="max-w-lg mx-auto">
              <h2 className="text-xl font-bold text-slate-800 mb-1 text-center">Upload your dataset</h2>
              <p className="text-slate-500 text-sm text-center mb-6">
                CleanSheet AI will automatically clean, analyze, and generate insights from your data.
              </p>
              {isAnyLoading ? (
                <div className="flex flex-col items-center gap-3 py-12">
                  <svg className="animate-spin w-8 h-8 text-blue-500" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <p className="text-slate-600 font-medium">{currentLoadingLabel}</p>
                </div>
              ) : (
                <DropZone onFile={handleFile} disabled={isAnyLoading} />
              )}
            </div>
          </div>
        )}

        {/* Data workspace */}
        {data && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Tab bar */}
            <div className="border-b border-slate-200 flex items-center px-2">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3.5 text-sm font-medium transition-colors relative
                    ${activeTab === tab.id
                      ? 'text-blue-600'
                      : 'text-slate-500 hover:text-slate-700'
                    }
                  `}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t-full" />
                  )}
                  {tab.id === 'cleaned' && data.changes.length > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">
                      {data.changes.length}
                    </span>
                  )}
                </button>
              ))}

              {/* Export button */}
              {activeTab === 'cleaned' && (
                <button
                  onClick={() => downloadCsv(data.cleanedHeaders, data.cleanedRows, data.fileName)}
                  className="ml-auto mr-2 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
                    text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export CSV
                </button>
              )}
            </div>

            {/* Tab content */}
            <div className="p-5">
              {activeTab === 'raw' && (
                <DataTable
                  headers={data.rawHeaders}
                  rows={data.rawRows}
                  caption={`Raw data — ${data.rawRows.length} rows, ${data.rawHeaders.length} columns`}
                />
              )}

              {activeTab === 'cleaned' && (
                <div className="space-y-5">
                  {/* Changes summary */}
                  {data.changes.length > 0 ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                      <h3 className="text-sm font-semibold text-blue-800 mb-2">
                        {data.changes.length} cleaning operation{data.changes.length > 1 ? 's' : ''} applied
                      </h3>
                      <ul className="space-y-1">
                        {data.changes.map((c, i) => (
                          <li key={i} className="text-xs text-blue-700 flex items-start gap-2">
                            <span className="text-blue-400 mt-0.5">&#10003;</span>
                            {c.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700">
                      Data is already clean — no changes needed.
                    </div>
                  )}
                  <DataTable
                    headers={data.cleanedHeaders}
                    rows={data.cleanedRows}
                    invalidCells={data.invalidCells}
                    caption={`Cleaned data — ${data.cleanedRows.length} rows, ${data.cleanedHeaders.length} columns`}
                  />
                </div>
              )}

              {activeTab === 'analysis' && (
                <AnalysisPanel analysis={data.analysis} />
              )}

              {activeTab === 'ai-report' && (
                <AIReportPanel
                  report={aiReport}
                  isLoading={!!loading['ai-report']}
                  onGenerate={handleGenerateReport}
                  hasApiKey={true} // server-side check; we show warning from API error if needed
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
