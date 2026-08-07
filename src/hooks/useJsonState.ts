import { useCallback, useEffect, useMemo, useState } from 'react'
import { parseJson, computeStats, buildTree, isLargeJson } from '../parser/jsonParser'
import type { JsonValue, ParseResult, JsonStats, TreeNode, Settings, ViewMode, ThemeMode } from '../types'
import { DEMO_JSON } from '../data/samples'

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  indent: 2,
  wrap: true,
  optimizedMode: false,
}

function loadSettings(): Settings {
  try {
    const stored = localStorage.getItem('jsonlens-settings')
    if (stored) return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }
  } catch { /* ignore */ }
  return DEFAULT_SETTINGS
}

function resolveTheme(theme: ThemeMode): 'dark' | 'light' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme
}

export function useJsonState(initialJson = DEMO_JSON) {
  const [input, setInput] = useState(initialJson)
  const [viewMode, setViewMode] = useState<ViewMode>('pretty')
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [effectiveTheme, setEffectiveTheme] = useState<'dark' | 'light'>(() => resolveTheme(loadSettings().theme))
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['root']))
  const [searchQuery, setSearchQuery] = useState('')
  const [searchMatchIndex, setSearchMatchIndex] = useState(0)

  const parseResult: ParseResult = useMemo(() => parseJson(input), [input])

  const stats: JsonStats = useMemo(
    () => computeStats(parseResult.data, new Blob([input]).size),
    [parseResult.data, input]
  )

  const tree: TreeNode | null = useMemo(
    () => (parseResult.valid && parseResult.data !== null ? buildTree(parseResult.data) : null),
    [parseResult]
  )

  const largeJson = useMemo(() => isLargeJson(stats), [stats])

  useEffect(() => {
    localStorage.setItem('jsonlens-settings', JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    const apply = () => {
      const resolved = resolveTheme(settings.theme)
      setEffectiveTheme(resolved)
      const root = document.documentElement
      root.classList.toggle('light', resolved === 'light')
      root.classList.toggle('dark', resolved === 'dark')
    }
    apply()

    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [settings.theme])

  const updateSettings = useCallback((partial: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...partial }))
  }, [])

  const toggleExpanded = useCallback((nodeId: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev)
      if (next.has(nodeId)) next.delete(nodeId)
      else next.add(nodeId)
      return next
    })
  }, [])

  const expandAll = useCallback((node: TreeNode) => {
    const ids = new Set<string>()
    function walk(n: TreeNode) {
      ids.add(n.id)
      n.children?.forEach(walk)
    }
    walk(node)
    setExpandedNodes(ids)
  }, [])

  const collapseAll = useCallback(() => {
    setExpandedNodes(new Set(['root']))
  }, [])

  const getIndent = useCallback(() => {
    if (settings.indent === 'tab') return '\t'
    return settings.indent
  }, [settings.indent])

  const formatOutput = useCallback(
    (value: JsonValue) => JSON.stringify(value, null, getIndent()),
    [getIndent]
  )

  return {
    input,
    setInput,
    viewMode,
    setViewMode,
    settings,
    effectiveTheme,
    updateSettings,
    parseResult,
    stats,
    tree,
    largeJson,
    selectedNodeId,
    setSelectedNodeId,
    expandedNodes,
    toggleExpanded,
    expandAll,
    collapseAll,
    searchQuery,
    setSearchQuery,
    searchMatchIndex,
    setSearchMatchIndex,
    getIndent,
    formatOutput,
  }
}

export type JsonState = ReturnType<typeof useJsonState>
