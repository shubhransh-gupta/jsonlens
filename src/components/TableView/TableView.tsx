import { useMemo, useState, useCallback } from 'react'
import { flattenForTable } from '../../parser/jsonParser'
import type { JsonValue } from '../../types'
import { copyToClipboard } from '../../utils/clipboard'
import { downloadFile } from '../../utils/download'
import { Button } from '../common/Button'

interface TableViewProps {
  data: JsonValue
}

type SortDir = 'asc' | 'desc'

export function TableView({ data }: TableViewProps) {
  const [sortCol, setSortCol] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 25

  const tableData = useMemo(() => flattenForTable(data), [data])

  const filteredRows = useMemo(() => {
    if (!tableData) return []
    let rows = [...tableData.rows]
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter((row) =>
        Object.values(row).some((v) => String(v).toLowerCase().includes(q))
      )
    }
    if (sortCol) {
      rows.sort((a, b) => {
        const av = a[sortCol]
        const bv = b[sortCol]
        const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true })
        return sortDir === 'asc' ? cmp : -cmp
      })
    }
    return rows
  }, [tableData, search, sortCol, sortDir])

  const totalPages = Math.ceil(filteredRows.length / pageSize)
  const pageRows = filteredRows.slice(page * pageSize, (page + 1) * pageSize)

  const handleSort = useCallback((col: string) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortCol(col); setSortDir('asc') }
  }, [sortCol])

  const exportCsv = useCallback(() => {
    if (!tableData) return
    const header = tableData.columns.join(',')
    const rows = filteredRows.map((row) =>
      tableData.columns.map((col) => {
        const val = row[col]
        const str = val === null || val === undefined ? '' : String(val)
        return str.includes(',') ? `"${str.replace(/"/g, '""')}"` : str
      }).join(',')
    )
    downloadFile([header, ...rows].join('\n'), 'export.csv', 'text/csv')
  }, [tableData, filteredRows])

  if (!tableData) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
        <div className="text-4xl mb-4 opacity-30">📊</div>
        <p className="text-zinc-400 text-sm max-w-xs">
          This JSON doesn't naturally fit a table. Try Tree View instead.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
        <input
          type="text"
          placeholder="Search rows..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
          className="flex-1 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 placeholder:text-zinc-600 outline-none focus:border-indigo-500/50"
        />
        <Button onClick={exportCsv} size="sm">Export CSV</Button>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs mono">
          <thead className="sticky top-0 bg-[var(--color-surface-raised)] z-10">
            <tr>
              {tableData.columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="text-left px-3 py-2 text-zinc-500 font-medium cursor-pointer hover:text-zinc-300 border-b border-white/5"
                >
                  {col}
                  {sortCol === col && (sortDir === 'asc' ? ' ↑' : ' ↓')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr key={i} className="hover:bg-white/[0.03] border-b border-white/[0.03]">
                {tableData.columns.map((col) => (
                  <td
                    key={col}
                    className="px-3 py-1.5 text-zinc-300 cursor-pointer"
                    onClick={() => copyToClipboard(String(row[col] ?? ''))}
                    title="Click to copy"
                  >
                    {row[col] === null ? (
                      <span className="text-zinc-600 italic">null</span>
                    ) : typeof row[col] === 'boolean' ? (
                      <span className="text-pink-400">{String(row[col])}</span>
                    ) : (
                      String(row[col])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-3 py-2 border-t border-white/5 text-xs text-zinc-500">
          <span>{filteredRows.length} rows</span>
          <div className="flex gap-1">
            <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <span className="px-2 py-1">{page + 1} / {totalPages}</span>
            <Button size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
