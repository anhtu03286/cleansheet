'use client'

import { Row, InvalidCellMap } from '@/types'

interface Props {
  headers: string[]
  rows: Row[]
  invalidCells?: InvalidCellMap
  maxRows?: number
  caption?: string
}

export default function DataTable({ headers, rows, invalidCells = {}, maxRows = 100, caption }: Props) {
  const displayRows = rows.slice(0, maxRows)

  if (rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-400 text-sm">
        No data to display.
      </div>
    )
  }

  return (
    <div>
      {caption && (
        <p className="text-xs text-slate-500 mb-2">{caption}</p>
      )}
      <div className="overflow-auto rounded-xl border border-slate-200 max-h-[460px]">
        <table className="min-w-full text-sm border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-100">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 border-b border-slate-200 w-10">#</th>
              {headers.map(h => (
                <th
                  key={h}
                  className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-b border-slate-200 whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, rowIdx) => (
              <tr key={rowIdx} className={rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                <td className="px-3 py-1.5 text-xs text-slate-400 border-b border-slate-100">{rowIdx + 1}</td>
                {headers.map(col => {
                  const invalid = invalidCells[rowIdx]?.[col]
                  const val = row[col]
                  return (
                    <td
                      key={col}
                      title={invalid ?? undefined}
                      className={`px-3 py-1.5 border-b border-slate-100 whitespace-nowrap max-w-[220px] truncate
                        ${invalid ? 'bg-red-50 text-red-700 font-medium' : 'text-slate-700'}
                      `}
                    >
                      {val === null || val === undefined ? (
                        <span className="text-slate-300 italic text-xs">null</span>
                      ) : (
                        String(val)
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400 mt-2">
        Showing {displayRows.length} of {rows.length} rows
        {Object.keys(invalidCells).length > 0 && (
          <span className="ml-3 text-red-500">
            &bull; Red cells = data quality issues (hover for details)
          </span>
        )}
      </p>
    </div>
  )
}
