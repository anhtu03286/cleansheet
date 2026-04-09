'use client'

import { AnalysisResult, ColumnType } from '@/types'

interface Props {
  analysis: AnalysisResult
}

const TYPE_COLORS: Record<ColumnType, string> = {
  string: 'bg-slate-100 text-slate-600',
  number: 'bg-blue-100 text-blue-700',
  email: 'bg-purple-100 text-purple-700',
  phone: 'bg-green-100 text-green-700',
  date: 'bg-orange-100 text-orange-700',
  unknown: 'bg-gray-100 text-gray-500',
}

function StatCard({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-1">
      <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</span>
      <span className="text-3xl font-bold text-slate-800">{value}</span>
      {sub && <span className="text-xs text-slate-400">{sub}</span>}
    </div>
  )
}

export default function AnalysisPanel({ analysis }: Props) {
  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Rows" value={analysis.rowCount.toLocaleString()} />
        <StatCard label="Columns" value={analysis.columnCount} />
        <StatCard
          label="Duplicate Rows"
          value={analysis.duplicateCount}
          sub={analysis.duplicateCount > 0 ? 'Consider removing' : 'None found'}
        />
        <StatCard
          label="Missing Cells"
          value={analysis.totalMissingCells}
          sub={analysis.totalMissingCells > 0 ? 'Across all columns' : 'No missing values'}
        />
      </div>

      {/* Column details */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Column Details</h3>
        <div className="overflow-auto rounded-xl border border-slate-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {['Column', 'Type', 'Missing', 'Unique', 'Sample Values'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600 border-b border-slate-200">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analysis.columns.map((col, i) => (
                <tr key={col.name} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-4 py-2 font-medium text-slate-800 border-b border-slate-100 whitespace-nowrap">
                    {col.name}
                  </td>
                  <td className="px-4 py-2 border-b border-slate-100">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[col.type]}`}>
                      {col.type}
                    </span>
                  </td>
                  <td className="px-4 py-2 border-b border-slate-100">
                    {col.missingCount > 0 ? (
                      <span className="text-amber-600 font-medium">{col.missingCount}</span>
                    ) : (
                      <span className="text-green-600">0</span>
                    )}
                  </td>
                  <td className="px-4 py-2 border-b border-slate-100 text-slate-600">{col.uniqueCount}</td>
                  <td className="px-4 py-2 border-b border-slate-100 text-slate-500 text-xs max-w-[240px] truncate">
                    {col.sampleValues.join(', ') || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
