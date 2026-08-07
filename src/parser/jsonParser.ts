import type { JsonValue, ParseError, ParseResult, JsonStats, TreeNode } from '../types'

export function parseJson(raw: string): ParseResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { valid: false, data: null, error: { message: 'Empty input', line: 1, column: 1 }, raw }
  }

  try {
    const data = JSON.parse(trimmed) as JsonValue
    return { valid: true, data, error: null, raw }
  } catch (e) {
    const error = extractParseError(e as Error, raw)
    return { valid: false, data: null, error, raw }
  }
}

function extractParseError(err: Error, raw: string): ParseError {
  const msg = err.message
  const posMatch = msg.match(/position\s+(\d+)/i)
  const pos = posMatch ? parseInt(posMatch[1], 10) : undefined

  let line = 1
  let column = 1
  if (pos !== undefined) {
    const before = raw.slice(0, pos)
    line = (before.match(/\n/g) || []).length + 1
    column = pos - (before.lastIndexOf('\n') + 1) + 1
  }

  let message = msg.replace(/^JSON\.parse:\s*/i, '')
  if (message.includes('Unexpected token')) {
    message = message.replace('Unexpected token', 'Unexpected token')
  }

  return { message, line, column, pos }
}

export function computeStats(value: JsonValue | null, rawSize: number): JsonStats {
  const stats: JsonStats = {
    size: rawSize,
    keys: 0,
    objects: 0,
    arrays: 0,
    strings: 0,
    numbers: 0,
    booleans: 0,
    nulls: 0,
    maxDepth: 0,
    nodeCount: 0,
  }

  if (value === null || value === undefined) return stats

  function walk(v: JsonValue, depth: number) {
    stats.nodeCount++
    stats.maxDepth = Math.max(stats.maxDepth, depth)

    if (v === null) {
      stats.nulls++
      return
    }
    if (typeof v === 'string') {
      stats.strings++
      return
    }
    if (typeof v === 'number') {
      stats.numbers++
      return
    }
    if (typeof v === 'boolean') {
      stats.booleans++
      return
    }
    if (Array.isArray(v)) {
      stats.arrays++
      v.forEach((item) => walk(item, depth + 1))
      return
    }
    if (typeof v === 'object') {
      stats.objects++
      for (const key of Object.keys(v)) {
        stats.keys++
        walk(v[key], depth + 1)
      }
    }
  }

  walk(value, 1)
  return stats
}

export function buildTree(value: JsonValue, key = 'root', path = '', jsonPath = '$'): TreeNode {
  const id = path || 'root'
  const type = getNodeType(value)

  const node: TreeNode = {
    id,
    key,
    path: path || 'root',
    jsonPath,
    type,
    value,
    depth: path ? path.split('.').filter(Boolean).length : 0,
  }

  if (type === 'object' && value !== null && typeof value === 'object' && !Array.isArray(value)) {
    node.children = Object.entries(value).map(([k, v]) => {
      const childPath = path ? `${path}.${k}` : k
      const childJsonPath = `${jsonPath}.${k}`
      return buildTree(v, k, childPath, childJsonPath)
    })
  } else if (type === 'array' && Array.isArray(value)) {
    node.children = value.map((v, i) => {
      const childPath = `${path}[${i}]`
      const childJsonPath = `${jsonPath}[${i}]`
      return buildTree(v, `[${i}]`, childPath, childJsonPath)
    })
  }

  return node
}

function getNodeType(value: JsonValue): TreeNode['type'] {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value as TreeNode['type']
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function isLargeJson(stats: JsonStats): boolean {
  return stats.size > 500_000 || stats.nodeCount > 5000
}

export function flattenForTable(value: JsonValue): { rows: Record<string, unknown>[]; columns: string[] } | null {
  if (Array.isArray(value) && value.length > 0) {
    if (value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item))) {
      const rows = value as Record<string, unknown>[]
      const colSet = new Set<string>()
      rows.forEach((row) => Object.keys(row).forEach((k) => colSet.add(k)))
      return { rows, columns: Array.from(colSet) }
    }
    return {
      rows: value.map((item, i) => ({ index: i, value: JSON.stringify(item) })),
      columns: ['index', 'value'],
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const entries = Object.entries(value)
    if (entries.length === 0) return null
    return {
      rows: entries.map(([k, v]) => ({
        key: k,
        type: v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v,
        value: typeof v === 'object' ? JSON.stringify(v) : v,
      })),
      columns: ['key', 'type', 'value'],
    }
  }

  return null
}

export function searchTree(node: TreeNode, query: string, results: { nodeId: string; path: string; key: string; value: string }[] = []) {
  const q = query.toLowerCase()
  const valStr = node.type === 'object' || node.type === 'array'
    ? ''
    : String(node.value)

  if (node.key.toLowerCase().includes(q) || valStr.toLowerCase().includes(q)) {
    results.push({
      nodeId: node.id,
      path: node.path,
      key: node.key,
      value: valStr,
    })
  }

  node.children?.forEach((child) => searchTree(child, query, results))
  return results
}

export function getNodeByPath(root: TreeNode, path: string): TreeNode | null {
  if (root.path === path || root.id === path) return root
  for (const child of root.children || []) {
    const found = getNodeByPath(child, path)
    if (found) return found
  }
  return null
}

export function getParentPaths(path: string): string[] {
  const parts: string[] = []
  const segments = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)
  for (let i = 1; i <= segments.length; i++) {
    parts.push(segments.slice(0, i).join('.'))
  }
  return parts
}
