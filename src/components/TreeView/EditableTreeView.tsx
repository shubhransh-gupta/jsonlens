import { useMemo, useState, useCallback, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { TreeNode } from '../../types'
import { cn } from '../../utils/cn'
import { copyToClipboard } from '../../utils/clipboard'
import { searchTree } from '../../parser/jsonParser'
import { canDeleteNode, canRenameNode } from '../../manipulation/jsonManipulator'

interface EditableTreeViewProps {
  tree: TreeNode
  expandedNodes: Set<string>
  onToggle: (id: string) => void
  selectedNodeId: string | null
  onSelect: (node: TreeNode) => void
  onDelete: (node: TreeNode) => void
  onRename: (node: TreeNode, newKey: string) => void
  searchQuery?: string
  searchMatchIndex?: number
  optimized?: boolean
}

interface FlatNode {
  node: TreeNode
  depth: number
}

function flattenVisible(node: TreeNode, expanded: Set<string>, depth = 0): FlatNode[] {
  const result: FlatNode[] = [{ node, depth }]
  if (expanded.has(node.id) && node.children) {
    node.children.forEach((child) => {
      result.push(...flattenVisible(child, expanded, depth + 1))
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

export function EditableTreeView({
  tree,
  expandedNodes,
  onToggle,
  selectedNodeId,
  onSelect,
  onDelete,
  onRename,
  searchQuery = '',
  searchMatchIndex = 0,
  optimized,
}: EditableTreeViewProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')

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
    estimateSize: () => 32,
    overscan: 20,
  })

  const startRename = useCallback((node: TreeNode) => {
    setRenamingId(node.id)
    setRenameValue(node.key)
  }, [])

  const commitRename = useCallback((node: TreeNode) => {
    if (renameValue.trim() && renameValue !== node.key) {
      onRename(node, renameValue.trim())
    }
    setRenamingId(null)
  }, [renameValue, onRename])

  const hasChildren = (node: TreeNode) =>
    node.type === 'object' || node.type === 'array'

  return (
    <div ref={parentRef} className="h-full overflow-auto p-2">
      {optimized && (
        <div className="mb-3 px-3 py-2 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
          Large JSON — optimized rendering active
        </div>
      )}
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const { node, depth } = flatNodes[virtualRow.index]
          const expanded = expandedNodes.has(node.id)
          const isSelected = selectedNodeId === node.id
          const isHovered = hoveredId === node.id
          const isRenaming = renamingId === node.id
          const isMatch = matchIds.has(node.id)
          const isActiveMatch = activeMatchId === node.id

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
                isActiveMatch && 'bg-indigo-500/20',
                isMatch && !isActiveMatch && 'bg-yellow-500/10',
                !isSelected && 'hover:bg-white/5'
              )}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => !isRenaming && onSelect(node)}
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

              {isRenaming ? (
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => commitRename(node)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(node)
                    if (e.key === 'Escape') setRenamingId(null)
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="px-1 py-0 rounded bg-white/10 border border-indigo-500/50 text-indigo-300 text-xs outline-none w-24"
                  autoFocus
                />
              ) : (
                <span className="text-indigo-400 shrink-0">{node.key}</span>
              )}

              {!isRenaming && node.type !== 'object' && node.type !== 'array' && (
                <>
                  <span className="text-zinc-600 shrink-0">:</span>
                  <span className={cn('truncate', typeColor(node.type))}>
                    {formatValue(node)}
                  </span>
                </>
              )}

              {(isHovered || isSelected) && !isRenaming && (
                <span className="ml-auto flex gap-0.5 shrink-0">
                  {canRenameNode(node.path) && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); startRename(node) }}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-white/5 hover:bg-white/10 text-zinc-400"
                      title="Rename field"
                    >
                      Rename
                    </button>
                  )}
                  {canDeleteNode(node.path) && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onDelete(node) }}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-red-500/10 hover:bg-red-500/20 text-red-400"
                      title="Delete field"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); copyToClipboard(node.jsonPath) }}
                    className="px-1.5 py-0.5 rounded text-[10px] bg-white/5 hover:bg-white/10 text-zinc-400"
                    title="Copy path"
                  >
                    Path
                  </button>
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
