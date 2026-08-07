import { useState, useCallback, useRef } from 'react'
import { cn } from '../../utils/cn'
import type { ViewMode, AppMode, TreeNode } from '../../types'
import type { JsonState } from '../../hooks/useJsonState'
import { applyTransform, type TransformType } from '../../transformers'
import { downloadFile } from '../../utils/download'
import { getSampleJson, type SampleKey } from '../../data/samples'
import { useUrlFetch } from '../../hooks/useUrlFetch'
import { formatBytes } from '../../parser/jsonParser'
import { JsonEditor } from '../Editor/JsonEditor'
import { PrettyView } from '../PrettyView/PrettyView'
import { RawView } from '../PrettyView/RawView'
import { TreeView } from '../TreeView/TreeView'
import { TableView } from '../TableView/TableView'
import { NodeInspector } from '../Inspector/NodeInspector'
import { StatisticsPanel } from '../Statistics/StatisticsPanel'
import { DepthMap } from '../DepthMap/DepthMap'
import { TransformPanel } from '../Transform/TransformToolbar'
import { CompareView } from '../Compare/CompareView'
import { ValidateView } from '../Validate/ValidateView'
import { ManipulateView } from '../Manipulate/ManipulateView'
import { RequestBuilderView } from '../RequestBuilder/RequestBuilderView'
import { Button } from '../common/Button'
import { CopyButton } from '../common/CopyButton'

interface WorkspaceProps {
  state: JsonState
  appMode: AppMode
  onAppModeChange: (mode: AppMode) => void
}

const VIEW_TABS: { mode: ViewMode; label: string }[] = [
  { mode: 'pretty', label: 'Pretty' },
  { mode: 'tree', label: 'Tree' },
  { mode: 'table', label: 'Table' },
  { mode: 'raw', label: 'Raw' },
]

const SAMPLE_OPTIONS: { key: SampleKey; label: string }[] = [
  { key: 'simple', label: 'Simple Object' },
  { key: 'nested', label: 'Nested API Response' },
  { key: 'ecommerce', label: 'E-commerce Response' },
  { key: 'github', label: 'GitHub API Response' },
  { key: 'complex', label: 'Complex Nested JSON' },
  { key: 'large', label: 'Large Dataset' },
]

export function Workspace({ state, appMode }: WorkspaceProps) {
  const {
    input, setInput, viewMode, setViewMode,
    settings, updateSettings, parseResult, stats, tree,
    largeJson, selectedNodeId, setSelectedNodeId,
    expandedNodes, toggleExpanded, expandAll, collapseAll,
    searchQuery, setSearchQuery, searchMatchIndex, setSearchMatchIndex,
    getIndent, formatOutput, effectiveTheme,
  } = state

  const [showInspector, setShowInspector] = useState(true)
  const [showStats, setShowStats] = useState(false)
  const [showDepthMap, setShowDepthMap] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [mobileTab, setMobileTab] = useState<'input' | 'preview'>('input')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { fetchJson, loading: urlLoading, result: urlResult } = useUrlFetch()
  const [urlInput, setUrlInput] = useState('')
  const [showUrlImport, setShowUrlImport] = useState(false)

  const selectedNode: TreeNode | null = tree && selectedNodeId
    ? findNode(tree, selectedNodeId)
    : null

  const handleFormat = useCallback(() => {
    if (parseResult.valid && parseResult.data !== null) {
      setInput(formatOutput(parseResult.data))
    }
  }, [parseResult, formatOutput, setInput])

  const handleMinify = useCallback(() => {
    if (parseResult.valid && parseResult.data !== null) {
      setInput(JSON.stringify(parseResult.data))
    }
  }, [parseResult, setInput])

  const handleTransform = useCallback((type: TransformType) => {
    if (!parseResult.valid || parseResult.data === null) return
    const result = applyTransform(type, parseResult.data, getIndent())
    setInput(typeof result === 'string' ? result : formatOutput(result))
  }, [parseResult, getIndent, formatOutput, setInput])

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setInput(text)
    }
    reader.readAsText(file)
    e.target.value = ''
  }, [setInput])

  const handleUrlFetch = useCallback(async () => {
    if (!urlInput.trim()) return
    const data = await fetchJson(urlInput.trim())
    if (data) setInput(formatOutput(data))
  }, [urlInput, fetchJson, formatOutput, setInput])

  if (appMode === 'compare') return <CompareView />
  if (appMode === 'validate') return <ValidateView />
  if (appMode === 'manipulate') return <ManipulateView state={state} />
  if (appMode === 'request') return <RequestBuilderView />
  if (appMode === 'transform') {
    return (
      <div className="max-w-[1600px] mx-auto">
        <TransformPanel
          onTransform={handleTransform}
          disabled={!parseResult.valid}
        />
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 pb-4">
      {/* Mobile tabs */}
      <div className="flex md:hidden gap-1 mb-3 p-1 rounded-lg bg-white/[0.03] border border-white/5">
        {(['input', 'preview'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={cn(
              'flex-1 py-2 rounded-md text-xs font-medium capitalize transition-colors',
              mobileTab === tab ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-[calc(100vh-280px)]">
        {/* Input Panel */}
        <div className={cn(
          'flex flex-col glass rounded-xl overflow-hidden',
          mobileTab !== 'input' && 'hidden md:flex'
        )}>
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Input</span>
            <div className="flex items-center gap-1 flex-wrap">
              <select
                className="text-[11px] px-2 py-1 rounded bg-white/5 border border-white/10 text-zinc-400 outline-none"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) setInput(getSampleJson(e.target.value as SampleKey))
                  e.target.value = ''
                }}
              >
                <option value="" disabled>Load Example</option>
                {SAMPLE_OPTIONS.map(({ key, label }) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <Button onClick={handleFormat}>Format</Button>
              <Button onClick={handleMinify}>Minify</Button>
              <Button onClick={() => setInput('')}>Clear</Button>
              <CopyButton text={input} label="Copy" />
              <Button onClick={() => fileInputRef.current?.click()}>Upload</Button>
              <Button onClick={() => setShowUrlImport(!showUrlImport)}>URL</Button>
              <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFileUpload} />
            </div>
          </div>

          {showUrlImport && (
            <div className="px-3 py-2 border-b border-white/5 flex gap-2">
              <input
                type="url"
                placeholder="https://api.example.com/data"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none focus:border-indigo-500/50"
              />
              <Button onClick={handleUrlFetch} disabled={urlLoading}>
                {urlLoading ? 'Fetching...' : 'Fetch'}
              </Button>
            </div>
          )}
          {urlResult && (
            <div className={cn(
              'px-3 py-1.5 text-xs border-b border-white/5',
              urlResult.ok ? 'text-green-400' : 'text-red-400'
            )}>
              {urlResult.ok
                ? `GET ${urlResult.status} ${urlResult.statusText} • ${urlResult.duration?.toFixed(2)}s • ${formatBytes(urlResult.size ?? 0)}`
                : urlResult.error}
            </div>
          )}

          <div className="flex-1 min-h-[300px] lg:min-h-[400px]">
            {!input.trim() ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <p className="text-zinc-500 text-sm font-medium">PASTE SOME JSON.</p>
                <p className="text-zinc-600 text-xs mt-1">We'll make sense of it.</p>
              </div>
            ) : (
              <JsonEditor
                value={input}
                onChange={setInput}
                error={parseResult.valid ? null : parseResult.error}
                theme={effectiveTheme}
              />
            )}
          </div>
        </div>

        {/* Preview Panel */}
        <div className={cn(
          'flex flex-col glass rounded-xl overflow-hidden',
          mobileTab !== 'preview' && 'hidden md:flex'
        )}>
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
            <div className="flex items-center gap-1">
              {VIEW_TABS.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                    viewMode === mode
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {viewMode === 'pretty' && (
                <>
                  <select
                    value={String(settings.indent)}
                    onChange={(e) => {
                      const v = e.target.value
                      updateSettings({ indent: v === 'tab' ? 'tab' : Number(v) as 2 | 4 })
                    }}
                    className="text-[11px] px-1.5 py-1 rounded bg-white/5 border border-white/10 text-zinc-400 outline-none"
                  >
                    <option value="2">2 spaces</option>
                    <option value="4">4 spaces</option>
                    <option value="tab">Tabs</option>
                  </select>
                  <Button
                    onClick={() => updateSettings({ wrap: !settings.wrap })}
                    size="sm"
                  >
                    Wrap {settings.wrap ? 'Off' : 'On'}
                  </Button>
                </>
              )}
              {viewMode === 'tree' && tree && (
                <>
                  <Button size="sm" onClick={() => expandAll(tree)}>Expand</Button>
                  <Button size="sm" onClick={collapseAll}>Collapse</Button>
                  <Button size="sm" onClick={() => setShowSearch(!showSearch)}>Search</Button>
                </>
              )}
              <CopyButton
                text={parseResult.valid && parseResult.data ? formatOutput(parseResult.data) : input}
                label="Copy"
              />
              <Button
                size="sm"
                onClick={() => {
                  const content = parseResult.valid && parseResult.data
                    ? formatOutput(parseResult.data)
                    : input
                  downloadFile(content, 'data.json')
                }}
              >
                Download
              </Button>
            </div>
          </div>

          {showSearch && (
            <div className="px-3 py-2 border-b border-white/5 flex gap-2">
              <input
                type="text"
                placeholder="Search JSON..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setSearchMatchIndex(0) }}
                className="flex-1 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none focus:border-indigo-500/50"
                autoFocus
              />
              <Button size="sm" onClick={() => setSearchMatchIndex((i) => Math.max(0, i - 1))}>Prev</Button>
              <Button size="sm" onClick={() => setSearchMatchIndex((i) => i + 1)}>Next</Button>
            </div>
          )}

          <div className="flex-1 min-h-[300px] lg:min-h-[400px] overflow-hidden">
            {!input.trim() ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="text-4xl mb-3 opacity-20">{'{ }'}</div>
                <p className="text-zinc-600 text-xs">Preview will appear here</p>
              </div>
            ) : !parseResult.valid ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
                <p className="text-red-400 text-sm font-medium">Something's broken.</p>
                {parseResult.error && (
                  <p className="text-zinc-500 text-xs mt-2">
                    Line {parseResult.error.line} • Column {parseResult.error.column}
                  </p>
                )}
              </div>
            ) : parseResult.data !== null && largeJson ? (
              <div className="h-full flex flex-col">
                <div className="px-4 py-3 text-xs text-amber-400 bg-amber-500/10 border-b border-amber-500/20">
                  That's a big one. {formatBytes(stats.size)} • {stats.nodeCount.toLocaleString()} nodes — optimized rendering active
                </div>
                {viewMode === 'pretty' && <PrettyView data={parseResult.data} indent={settings.indent} wrap={settings.wrap} />}
                {viewMode === 'tree' && tree && (
                  <TreeView
                    tree={tree}
                    expandedNodes={expandedNodes}
                    onToggle={toggleExpanded}
                    selectedNodeId={selectedNodeId}
                    onSelect={(n) => { setSelectedNodeId(n.id); setShowInspector(true) }}
                    searchQuery={searchQuery}
                    searchMatchIndex={searchMatchIndex}
                    optimized
                  />
                )}
                {viewMode === 'table' && <TableView data={parseResult.data} />}
                {viewMode === 'raw' && <RawView raw={input} wrap={settings.wrap} />}
              </div>
            ) : parseResult.data !== null ? (
              <>
                {viewMode === 'pretty' && <PrettyView data={parseResult.data} indent={settings.indent} wrap={settings.wrap} />}
                {viewMode === 'tree' && tree && (
                  <TreeView
                    tree={tree}
                    expandedNodes={expandedNodes}
                    onToggle={toggleExpanded}
                    selectedNodeId={selectedNodeId}
                    onSelect={(n) => { setSelectedNodeId(n.id); setShowInspector(true) }}
                    searchQuery={searchQuery}
                    searchMatchIndex={searchMatchIndex}
                  />
                )}
                {viewMode === 'table' && <TableView data={parseResult.data} />}
                {viewMode === 'raw' && <RawView raw={input} wrap={settings.wrap} />}
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="mt-3 glass rounded-lg px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          {parseResult.valid ? (
            <span className="text-green-400 font-medium">✓ Valid JSON</span>
          ) : input.trim() ? (
            <span className="text-red-400 font-medium">✕ Invalid JSON</span>
          ) : (
            <span className="text-zinc-600">Waiting for input</span>
          )}
          {parseResult.valid && (
            <span className="text-zinc-500">
              {stats.keys} keys • {stats.arrays} arrays • depth {stats.maxDepth}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowStats(!showStats)} className="text-zinc-500 hover:text-zinc-300">
            Stats
          </button>
          <button type="button" onClick={() => setShowDepthMap(!showDepthMap)} className="text-zinc-500 hover:text-zinc-300">
            Depth Map
          </button>
          <button type="button" onClick={() => setShowInspector(!showInspector)} className="text-zinc-500 hover:text-zinc-300">
            Inspector
          </button>
        </div>
      </div>

      {/* Bottom panels */}
      <div className="mt-3 grid grid-cols-1 lg:grid-cols-3 gap-3">
        {showStats && (
          <div className="glass rounded-lg animate-fade-in">
            <StatisticsPanel stats={stats} valid={parseResult.valid} />
          </div>
        )}
        {showDepthMap && tree && (
          <div className="glass rounded-lg max-h-64 overflow-auto animate-fade-in">
            <DepthMap tree={tree} selectedId={selectedNodeId} />
          </div>
        )}
        {showInspector && selectedNode && viewMode === 'tree' && (
          <div className="animate-fade-in">
            <NodeInspector node={selectedNode} onClose={() => setSelectedNodeId(null)} />
          </div>
        )}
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
