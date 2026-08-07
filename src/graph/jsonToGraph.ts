import type { Node, Edge } from '@xyflow/react'
import type { JsonValue } from '../types'

export type GraphRowType = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array'

export interface GraphRow {
  key: string
  displayValue: string
  valueType: GraphRowType
  path: string
  colorPreview?: string
}

export interface JsonGraphNodeData {
  path: string
  title: string
  rows: GraphRow[]
  [key: string]: unknown
}

const MAX_NODES = 400

function getValueType(value: JsonValue): GraphRowType {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value as GraphRowType
}

function formatPrimitive(value: JsonValue): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  return String(value)
}

function isHexColor(value: JsonValue): value is string {
  return typeof value === 'string' && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value)
}

function inferItemTitle(item: JsonValue, fallback: string): string {
  if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
    const obj = item as Record<string, JsonValue>
    if (typeof obj.name === 'string') return obj.name
    if (typeof obj.title === 'string') return obj.title
    if (typeof obj.id === 'string') return obj.id
    if (typeof obj.id === 'number') return String(obj.id)
  }
  return fallback
}

function buildPropPath(parentPath: string, key: string): string {
  if (!parentPath || parentPath === 'root') return key
  return `${parentPath}.${key}`
}

function pathToNodeId(path: string): string {
  return `n:${path}`
}

export function jsonToGraph(data: JsonValue): { nodes: Node<JsonGraphNodeData>[]; edges: Edge[]; truncated: boolean } {
  const nodes: Node<JsonGraphNodeData>[] = []
  const edges: Edge[] = []
  let nodeCount = 0
  let truncated = false

  function walk(
    value: JsonValue,
    path: string,
    title: string,
    parentId?: string,
    edgeLabel?: string
  ): string {
    if (truncated) return ''
    if (value === null || typeof value !== 'object') return ''

    if (nodeCount >= MAX_NODES) {
      truncated = true
      return ''
    }
    nodeCount++

    const nodeId = pathToNodeId(path)

    if (Array.isArray(value)) {
      const rows: GraphRow[] = [{
        key: title,
        displayValue: `[${value.length} items]`,
        valueType: 'array',
        path,
      }]

      nodes.push({
        id: nodeId,
        type: 'jsonNode',
        position: { x: 0, y: 0 },
        draggable: true,
        dragHandle: '.node-drag-handle',
        style: { width: NODE_WIDTH, height: estimateNodeHeight(rows) },
        data: { path, title, rows },
      })

      if (parentId && edgeLabel) {
        edges.push({
          id: `${parentId}-${nodeId}`,
          source: parentId,
          target: nodeId,
          label: edgeLabel,
          type: 'smoothstep',
        })
      }

      value.forEach((item, i) => {
        if (item !== null && typeof item === 'object') {
          const itemPath = `${path}[${i}]`
          walk(item, itemPath, inferItemTitle(item, `[${i}]`), nodeId, title)
        }
      })

      return nodeId
    }

    const obj = value as Record<string, JsonValue>
    const rows: GraphRow[] = Object.entries(obj).map(([k, v]) => {
      const propPath = buildPropPath(path, k)
      if (v !== null && typeof v === 'object') {
        return {
          key: k,
          displayValue: Array.isArray(v) ? `[${v.length} items]` : `{${Object.keys(v).length} keys}`,
          valueType: getValueType(v),
          path: propPath,
        }
      }
      return {
        key: k,
        displayValue: formatPrimitive(v),
        valueType: getValueType(v),
        path: propPath,
        colorPreview: isHexColor(v) ? v : undefined,
      }
    })

    nodes.push({
      id: nodeId,
      type: 'jsonNode',
      position: { x: 0, y: 0 },
      draggable: true,
      dragHandle: '.node-drag-handle',
      style: { width: NODE_WIDTH, height: estimateNodeHeight(rows) },
      data: { path, title, rows },
    })

    if (parentId && edgeLabel) {
      edges.push({
        id: `${parentId}-${nodeId}`,
        source: parentId,
        target: nodeId,
        label: edgeLabel,
        type: 'smoothstep',
      })
    }

    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && typeof v === 'object') {
        const propPath = buildPropPath(path, k)
        if (Array.isArray(v)) {
          v.forEach((item, i) => {
            if (item !== null && typeof item === 'object') {
              walk(item, `${propPath}[${i}]`, inferItemTitle(item, k), nodeId, k)
            }
          })
        } else {
          walk(v, propPath, k, nodeId, k)
        }
      }
    }

    return nodeId
  }

  walk(data, 'root', 'root')
  return { nodes, edges, truncated }
}

export function estimateNodeHeight(rows: GraphRow[]): number {
  return 36 + rows.length * 26 + 8
}

export const NODE_WIDTH = 240
