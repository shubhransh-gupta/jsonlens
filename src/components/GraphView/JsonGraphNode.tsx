import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { cn } from '../../utils/cn'
import type { JsonGraphNodeData, GraphRowType } from '../../graph/jsonToGraph'

export type JsonGraphNodeType = Node<JsonGraphNodeData, 'jsonNode'>

function rowValueClass(type: GraphRowType): string {
  switch (type) {
    case 'string': return 'text-emerald-600 dark:text-emerald-400'
    case 'number': return 'text-amber-600 dark:text-amber-400'
    case 'boolean': return 'text-pink-600 dark:text-pink-400'
    case 'null': return 'text-zinc-400'
    case 'object':
    case 'array':
      return 'text-indigo-600 dark:text-indigo-400 italic'
    default:
      return 'text-zinc-700 dark:text-zinc-300'
  }
}

export const JsonGraphNode = memo(function JsonGraphNode({
  data,
  selected,
}: NodeProps<JsonGraphNodeType>) {
  return (
    <div
      className={cn(
        'rounded-lg border shadow-md min-w-[220px] max-w-[280px] overflow-hidden',
        'bg-white dark:bg-zinc-900',
        'border-zinc-200 dark:border-zinc-700',
        selected && 'ring-2 ring-indigo-500 border-indigo-500/50 shadow-indigo-500/20'
      )}
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-indigo-500 !border-0" />

      <div className="px-3 py-1.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide truncate block">
          {data.title}
        </span>
      </div>

      <div className="py-1">
        {data.rows.length === 0 ? (
          <p className="px-3 py-2 text-xs text-zinc-400 italic">Empty object</p>
        ) : (
          data.rows.map((row) => (
            <div
              key={row.path}
              className="flex items-center gap-1.5 px-3 py-0.5 text-[11px] leading-5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
            >
              <span className="text-indigo-600 dark:text-indigo-400 font-medium shrink-0">{row.key}</span>
              <span className="text-zinc-400">:</span>
              {row.colorPreview && (
                <span
                  className="w-3 h-3 rounded-sm border border-zinc-300 dark:border-zinc-600 shrink-0"
                  style={{ backgroundColor: row.colorPreview }}
                />
              )}
              <span className={cn('truncate', rowValueClass(row.valueType))}>
                {row.displayValue}
              </span>
            </div>
          ))
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-indigo-500 !border-0" />
    </div>
  )
})
