import { formatBytes } from '../../parser/jsonParser'
import type { JsonStats } from '../../types'

interface StatisticsPanelProps {
  stats: JsonStats
  valid: boolean
}

export function StatisticsPanel({ stats, valid }: StatisticsPanelProps) {
  const items = [
    { label: 'Size', value: formatBytes(stats.size) },
    { label: 'Keys', value: stats.keys },
    { label: 'Objects', value: stats.objects },
    { label: 'Arrays', value: stats.arrays },
    { label: 'Strings', value: stats.strings },
    { label: 'Numbers', value: stats.numbers },
    { label: 'Booleans', value: stats.booleans },
    { label: 'Nulls', value: stats.nulls },
    { label: 'Max Depth', value: stats.maxDepth },
    { label: 'Nodes', value: stats.nodeCount },
  ]

  return (
    <div className="p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
        JSON Statistics
      </h3>
      {!valid ? (
        <p className="text-xs text-red-400">Invalid JSON — statistics unavailable</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          {items.map(({ label, value }) => (
            <div key={label} className="flex justify-between text-xs">
              <dt className="text-zinc-500">{label}</dt>
              <dd className="mono text-zinc-300 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
