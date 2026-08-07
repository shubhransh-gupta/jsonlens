import { useState, useCallback, useMemo } from 'react'
import type { JsonState } from '../../hooks/useJsonState'
import type { TreeNode } from '../../types'
import { buildTree } from '../../parser/jsonParser'
import {
  deleteAtPath,
  renameKeyAtPath,
  filterArrayAtPath,
  getAtPath,
  type FilterOptions,
} from '../../manipulation/jsonManipulator'
import { applyTransform } from '../../transformers'
import { convertJson, type ExportFormat } from '../../converters'
import { EditableTreeView } from '../TreeView/EditableTreeView'
import { NodeInspector } from '../Inspector/NodeInspector'
import { ConvertPanel } from '../Convert/ConvertPanel'
import { Button } from '../common/Button'
import { cn } from '../../utils/cn'

interface ManipulateViewProps {
  state: JsonState
}

export function ManipulateView({ state }: ManipulateViewProps) {
  const {
    parseResult,
    formatOutput,
    setInput,
    expandedNodes,
    toggleExpanded,
    expandAll,
    collapseAll,
    selectedNodeId,
    setSelectedNodeId,
    largeJson,
    getIndent,
  } = state

  const [exportFormat, setExportFormat] = useState<ExportFormat>('json')
  const [filterField, setFilterField] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [filterOp, setFilterOp] = useState<FilterOptions['operator']>('contains')
  const [filterPath, setFilterPath] = useState('')
  const [showFilter, setShowFilter] = useState(false)

  const data = parseResult.valid ? parseResult.data : null
  const liveTree = useMemo(
    () => (data !== null ? buildTree(data) : null),
    [data]
  )

  const selectedNode: TreeNode | null = liveTree && selectedNodeId
    ? findNode(liveTree, selectedNodeId)
    : null

  const convertedOutput = useMemo(() => {
    if (!data) return ''
    return convertJson(data, exportFormat, getIndent())
  }, [data, exportFormat, getIndent])

  const applyChange = useCallback((newData: typeof data) => {
    if (newData !== null) setInput(formatOutput(newData))
  }, [setInput, formatOutput])

  const handleDelete = useCallback((node: TreeNode) => {
    if (!data) return
    applyChange(deleteAtPath(data, node.path))
    setSelectedNodeId(null)
  }, [data, applyChange, setSelectedNodeId])

  const handleRename = useCallback((node: TreeNode, newKey: string) => {
    if (!data) return
    applyChange(renameKeyAtPath(data, node.path, newKey))
  }, [data, applyChange])

  const handleFlatten = useCallback(() => {
    if (!data) return
    const result = applyTransform('flatten', data, getIndent())
    applyChange(result as typeof data)
  }, [data, getIndent, applyChange])

  const handleFilter = useCallback(() => {
    if (!data || !filterPath || !filterField) return
    const arr = getAtPath(data, filterPath)
    if (!Array.isArray(arr)) return
    applyChange(filterArrayAtPath(data, filterPath, {
      field: filterField,
      operator: filterOp,
      value: filterValue,
    }))
    setShowFilter(false)
  }, [data, filterPath, filterField, filterOp, filterValue, applyChange])

  const arrayPaths = useMemo(() => {
    if (!liveTree) return []
    const paths: string[] = []
    function walk(node: TreeNode) {
      if (node.type === 'array') paths.push(node.path)
      node.children?.forEach(walk)
    }
    walk(liveTree)
    return paths
  }, [liveTree])

  return (
    <div className="max-w-[1600px] mx-auto px-4 pb-4 animate-fade-in">
      {/* Value proposition */}
      <div className="mb-4 glass rounded-xl p-5 border border-indigo-500/10">
        <p className="text-sm text-zinc-400 mb-1">Everyone uses JSON formatters.</p>
        <p className="text-lg font-semibold text-zinc-100">Make something much more powerful.</p>
        <p className="text-xs text-zinc-500 mt-2">
          Paste huge JSON, then visually manipulate it — delete fields, rename keys, filter arrays, flatten, and convert to TypeScript, Swift, or Kotlin. Everything client-side.
        </p>
      </div>

      {!parseResult.valid || !data ? (
        <div className="glass rounded-xl p-12 text-center">
          <p className="text-zinc-500 text-sm">Paste valid JSON in the workspace to start manipulating.</p>
          <p className="text-zinc-600 text-xs mt-2">Switch to Format tab, paste your JSON, then return here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 min-h-[calc(100vh-360px)]">
          {/* Visual tree manipulator */}
          <div className="xl:col-span-2 flex flex-col glass rounded-xl overflow-hidden min-h-[400px]">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 flex-wrap gap-2">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Visual Editor
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {liveTree && (
                  <>
                    <Button size="sm" onClick={() => expandAll(liveTree)}>Expand All</Button>
                    <Button size="sm" onClick={collapseAll}>Collapse</Button>
                  </>
                )}
                <Button size="sm" onClick={handleFlatten}>Flatten</Button>
                <Button size="sm" onClick={() => setShowFilter(!showFilter)}>Filter</Button>
              </div>
            </div>

            {showFilter && (
              <div className="px-3 py-2 border-b border-white/5 flex flex-wrap gap-2 items-end">
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase">Array</label>
                  <select
                    value={filterPath}
                    onChange={(e) => setFilterPath(e.target.value)}
                    className="block mt-0.5 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none"
                  >
                    <option value="">Select array...</option>
                    {arrayPaths.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase">Field</label>
                  <input
                    type="text"
                    placeholder="name"
                    value={filterField}
                    onChange={(e) => setFilterField(e.target.value)}
                    className="block mt-0.5 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none w-24"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 uppercase">Operator</label>
                  <select
                    value={filterOp}
                    onChange={(e) => setFilterOp(e.target.value as FilterOptions['operator'])}
                    className="block mt-0.5 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none"
                  >
                    <option value="contains">contains</option>
                    <option value="equals">equals</option>
                    <option value="exists">exists</option>
                    <option value="notNull">not null</option>
                  </select>
                </div>
                {(filterOp === 'contains' || filterOp === 'equals') && (
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">Value</label>
                    <input
                      type="text"
                      value={filterValue}
                      onChange={(e) => setFilterValue(e.target.value)}
                      className="block mt-0.5 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none w-28"
                    />
                  </div>
                )}
                <Button size="sm" onClick={handleFilter}>Apply Filter</Button>
              </div>
            )}

            <div className="flex-1 min-h-0">
              {liveTree && (
                <EditableTreeView
                  tree={liveTree}
                  expandedNodes={expandedNodes}
                  onToggle={toggleExpanded}
                  selectedNodeId={selectedNodeId}
                  onSelect={(n) => setSelectedNodeId(n.id)}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  optimized={largeJson}
                />
              )}
            </div>

            {/* ASCII preview hint */}
            <div className="px-3 py-2 border-t border-white/5 bg-white/[0.02]">
              <pre className="mono text-[10px] text-zinc-600 leading-relaxed m-0">
{`users
 ├── [0]
 │   ├── name
 │   ├── email
 │   └── address
 ├── [1]
 ...`}
              </pre>
            </div>
          </div>

          {/* Convert + Inspector */}
          <div className="flex flex-col gap-3 min-h-[400px]">
            <div className="flex-1 glass rounded-xl overflow-hidden min-h-[280px]">
              <ConvertPanel
                output={convertedOutput}
                format={exportFormat}
                onFormatChange={setExportFormat}
                disabled={!data}
              />
            </div>
            {selectedNode && (
              <div className="animate-fade-in">
                <NodeInspector node={selectedNode} onClose={() => setSelectedNodeId(null)} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feature pills */}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {['Delete field', 'Rename field', 'Filter objects', 'Flatten', 'Convert'].map((f) => (
          <span
            key={f}
            className={cn(
              'px-3 py-1 rounded-full text-[11px] font-medium',
              'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
            )}
          >
            {f}
          </span>
        ))}
      </div>
    </div>
  )
}

function findNode(tree: TreeNode, id: string): TreeNode | null {
  if (tree.id === id) return tree
  for (const child of tree.children || []) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}
