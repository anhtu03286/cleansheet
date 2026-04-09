'use client'

import { useState } from 'react'
import { AIReportResult } from '@/types'

interface Props {
  report: AIReportResult | null
  isLoading: boolean
  onGenerate: (prompt: string) => void
  hasApiKey: boolean
}

export default function AIReportPanel({ report, isLoading, onGenerate, hasApiKey }: Props) {
  const [prompt, setPrompt] = useState(
    'Analyze this dataset and find data quality issues, patterns, and suggest improvements.'
  )

  return (
    <div className="space-y-5">
      {/* Prompt input */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          What would you like the AI to analyze?
        </label>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          rows={3}
          disabled={isLoading}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            resize-none disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder="Describe what you want the AI to analyze..."
        />
      </div>

      {!hasApiKey && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          <svg className="w-5 h-5 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-medium">AI API key not configured</p>
            <p className="mt-0.5 text-amber-700">
              Add <code className="bg-amber-100 px-1 rounded">CURSOR_API_KEY</code> to your <code className="bg-amber-100 px-1 rounded">.env.local</code> file to enable this feature.
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => onGenerate(prompt)}
        disabled={isLoading || !prompt.trim()}
        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700
          text-white text-sm font-semibold rounded-xl transition-colors
          disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Generating...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Generate AI Report
          </>
        )}
      </button>

      {/* Report display */}
      {report && (
        <div className="space-y-4 mt-2">
          {report.summary && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-blue-800 mb-2">Summary</h3>
              <p className="text-sm text-blue-700 leading-relaxed">{report.summary}</p>
            </div>
          )}

          {report.issues.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-red-800 mb-3">Data Issues</h3>
              <ul className="space-y-1.5">
                {report.issues.map((issue, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                    <span className="mt-0.5 shrink-0 w-4 h-4 rounded-full bg-red-200 flex items-center justify-center text-xs font-bold text-red-700">
                      !
                    </span>
                    {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {report.suggestions.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-green-800 mb-3">Suggestions</h3>
              <ul className="space-y-1.5">
                {report.suggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-green-700">
                    <span className="mt-0.5 shrink-0 text-green-500">&#10003;</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
