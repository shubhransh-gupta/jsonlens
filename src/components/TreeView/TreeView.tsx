import { useMemo, useState, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef } from 'react'
import type { TreeNode } from '../../types'
import { cn } from '../../utils/cn'
import { copyToClipboard } from '../../utils/clipboard'
import { searchTree } from '../../parser/jsonParser'
import { useContractNodeActions } from '../../contracts/ContractNodeContext'

interface TreeViewProps {
  tree: TreeNode
  expandedNodes: Set<string>
  onToggle: (id: string) => void
  selectedNodeId: string | null
  onSelect: (node: TreeNode) => void
  searchQuery: string
  searchMatchIndex: number
  optimized?: boolean
}

interface FlatNode {
  node: TreeNode
  depth: number
  isLast: boolean
  prefix: string
}

function flattenVisible(
  node: TreeNode,
  expanded: Set<string>,
  depth = 0,
  prefix = '',
  isLast = true
): FlatNode[] {
  const result: FlatNode[] = [{ node, depth, isLast, prefix }]
  if (expanded.has(node.id) && node.children) {
    node.children.forEach((child, i) => {
      const last = i === node.children!.length - 1
      result.push(...flattenVisible(child, expanded, depth + 1, prefix, last))
    })
  }
  return result
}

function formatValue(node: TreeNode): string {
  if (node.type === 'string') return `"${node.value}"`
  if (node.type === 'null') return 'null'
  if (node.type === 'object') return `{${node.children?.length ?? 0}}`
  if (node.type === 'array') return `[${node.children?.length ?? 0}]`
  return String(node.value)
}

function typeColor(type: TreeNode['type']): string {
  switch (type) {
    case 'string': return 'text-green-400'
    case 'number': return 'text-amber-400'
    case 'boolean': return 'text-pink-400'
    case 'null': return 'text-zinc-500'
    default: return 'text-zinc-300'
  }
}

export function TreeView({
  tree,
  expandedNodes,
  onToggle,
  selectedNodeId,
  onSelect,
  searchQuery,
  searchMatchIndex,
  optimized,
}: TreeViewProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const { pinnedPaths, commentCounts, onTogglePin, onOpenComment } = useContractNodeActions()

  const matches = useMemo(
    () => (searchQuery ? searchTree(tree, searchQuery) : []),
    [tree, searchQuery]
  )

  const matchIds = useMemo(() => new Set(matches.map((m) => m.nodeId)), [matches])
  const activeMatchId = matches[searchMatchIndex]?.nodeId

  const flatNodes = useMemo(
    () => flattenVisible(tree, expandedNodes),
    [tree, expandedNodes]
  )

  const virtualizer = useVirtualizer({
    count: flatNodes.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 28,
    overscan: 20,
  })

  const handleCopy = useCallback(async (node: TreeNode, type: 'value' | 'path' | 'json') => {
    let text = ''
    if (type === 'value') text = formatValue(node)
    else if (type === 'path') text = node.jsonPath
    else text = JSON.stringify(node.value, null, 2)

    await copyToClipboard(text)
    setCopiedId(`${node.id}-${type}`)
    setTimeout(() => setCopiedId(null), 1200)
  }, [])

  const hasChildren = (node: TreeNode) =>
    node.type === 'object' || node.type === 'array'

  return (
    <div ref={parentRef} className="h-full overflow-auto p-2">
      {optimized && (
        <div className="mb-3 px-3 py-2 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
          Large JSON detected — rendering optimized mode
        </div>
      )}
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const { node, depth } = flatNodes[virtualRow.index]
          const expanded = expandedNodes.has(node.id)
          const isSelected = selectedNodeId === node.id
          const isMatch = matchIds.has(node.id)
          const isActiveMatch = activeMatchId === node.id
          const isHovered = hoveredId === node.id
          const nodePath = node.jsonPath || '$'
          const isPinned = pinnedPaths.has(nodePath)
          const commentCount = commentCounts.get(nodePath) ?? 0

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className={cn(
                'group flex items-center gap-1 px-2 rounded-md cursor-pointer transition-colors mono text-[13px]',
                isSelected && 'bg-indigo-500/15 ring-1 ring-indigo-500/30',
                isPinned && !isSelected && 'bg-amber-500/10 ring-1 ring-amber-500/25',
                isActiveMatch && 'bg-indigo-500/20',
                isMatch && !isActiveMatch && 'bg-yellow-500/10',
                !isSelected && !isPinned && 'hover:bg-white/5'
              )}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelect(node)}
            >
              <span style={{ width: depth * 16 }} className="shrink-0" />
              {hasChildren(node) ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onToggle(node.id) }}
                  className="w-4 h-4 flex items-center justify-center text-zinc-500 hover:text-zinc-300 shrink-0"
                >
                  {expanded ? '▼' : '▶'}
                </button>
              ) : (
                <span className="w-4 shrink-0 text-zinc-600">├</span>
              )}
              <span className="text-indigo-400 shrink-0">{node.key}</span>
              {node.type !== 'object' && node.type !== 'array' && (
                <>
                  <span className="text-zinc-600 shrink-0">:</span>
                  <span className={cn('truncate', typeColor(node.type))}>
                    {formatValue(node)}
                  </span>
                </>
              )}
              {(isPinned || commentCount > 0) && (
                <span className="flex items-center gap-1 ml-1 shrink-0 text-[10px]">
                  {isPinned && (
                    <span className="px-1 rounded bg-amber-500/20 text-amber-400" title="Pinned field">
                      📌
                    </span>
                  )}
                  {commentCount > 0 && (
                    <span className="px-1 rounded bg-indigo-500/20 text-indigo-300" title={`${commentCount} comment(s)`}>
                      💬 {commentCount}
                    </span>
                  )}
                </span>
              )}
              {(isHovered || isSelected) && (
                <span className="ml-auto flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {onTogglePin && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onTogglePin(nodePath) }}
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] transition-colors',
                        isPinned
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-white/5 hover:bg-white/10 text-zinc-400'
                      )}
                      title={isPinned ? 'Unpin field' : 'Pin field'}
                    >
                      📌
                    </button>
                  )}
                  {onOpenComment && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onOpenComment(nodePath) }}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-white/5 hover:bg-white/10 text-zinc-400"
                      title="Comment on field"
                    >
                      💬
                    </button>
                  )}
                  {(['value', 'path', 'json'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleCopy(node, t) }}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-white/5 hover:bg-white/10 text-zinc-400"
                      title={`Copy ${t}`}
                    >
                      {copiedId === `${node.id}-${t}` ? '✓' : t === 'value' ? 'Val' : t === 'path' ? 'Path' : 'JSON'}
                    </button>
                  ))}
                </span>
              )}
            </div>
          )
        })}
      </div>
      {searchQuery && (
        <div className="sticky bottom-0 px-3 py-1.5 text-xs text-zinc-500 bg-[var(--color-surface-raised)] border-t border-white/5">
          {matches.length} match{matches.length !== 1 ? 'es' : ''}
        </div>
      )}
    </div>
  )
}
