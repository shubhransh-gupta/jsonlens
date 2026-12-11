import { memo } from 'react'
import { Handle, Position, NodeResizer, type Node, type NodeProps } from '@xyflow/react'
import { cn } from '../../utils/cn'
import type { JsonGraphNodeData, GraphRowType } from '../../graph/jsonToGraph'
import { NODE_WIDTH, estimateNodeHeight } from '../../graph/jsonToGraph'
import { useContractNodeActions } from '../../contracts/ContractNodeContext'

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
  width,
  height,
}: NodeProps<JsonGraphNodeType>) {
  const nodeWidth = width ?? NODE_WIDTH
  const nodeHeight = height ?? estimateNodeHeight(data.rows)
  const { pinnedPaths, commentCounts, onTogglePin, onOpenComment } = useContractNodeActions()
  const nodePath = data.path || '$'
  const isNodePinned = pinnedPaths.has(nodePath)
  const nodeCommentCount = commentCounts.get(nodePath) ?? 0

  return (
    <>
      <NodeResizer
        minWidth={160}
        minHeight={48}
        isVisible={selected}
        lineClassName="!border-indigo-500"
        handleClassName="!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-zinc-900"
      />

      <div
        style={{ width: nodeWidth, height: nodeHeight }}
        className={cn(
          'rounded-lg border shadow-md overflow-hidden flex flex-col',
          'bg-white dark:bg-zinc-900',
          'border-zinc-200 dark:border-zinc-700',
          isNodePinned && !selected && 'ring-2 ring-amber-400/70 border-amber-400/50',
          selected && 'ring-2 ring-indigo-500 border-indigo-500/50 shadow-indigo-500/20'
        )}
      >
        <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-indigo-500 !border-0" />

        <div className="node-drag-handle px-3 py-1.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 cursor-grab active:cursor-grabbing flex items-center gap-1.5 shrink-0">
          <span className="text-zinc-400 text-[10px] select-none" aria-hidden>⠿</span>
          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide truncate block flex-1">
            {data.title}
          </span>
          {nodeCommentCount > 0 && (
            <span className="px-1 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] font-medium shrink-0">
              💬 {nodeCommentCount}
            </span>
          )}
          {onTogglePin && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onTogglePin(nodePath) }}
              className={cn(
                'px-1 py-0.5 rounded text-[10px] transition-colors shrink-0',
                isNodePinned
                  ? 'bg-amber-500/20 text-amber-500'
                  : 'text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              )}
              title={isNodePinned ? 'Unpin node' : 'Pin node'}
            >
              📌
            </button>
          )}
          {onOpenComment && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenComment(nodePath) }}
              className="px-1 py-0.5 rounded text-[10px] text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 shrink-0"
              title="Comment on node"
            >
              💬
            </button>
          )}
        </div>

        <div className="py-1 overflow-auto flex-1 min-h-0">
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
    </>
  )
})
