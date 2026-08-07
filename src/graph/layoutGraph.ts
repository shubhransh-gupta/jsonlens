import dagre from 'dagre'
import type { Node, Edge } from '@xyflow/react'
import { NODE_WIDTH, estimateNodeHeight, type JsonGraphNodeData } from './jsonToGraph'

export function layoutGraph(
  nodes: Node<JsonGraphNodeData>[],
  edges: Edge[],
  direction: 'LR' | 'TB' = 'LR'
): Node<JsonGraphNodeData>[] {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 100, marginx: 40, marginy: 40 })

  nodes.forEach((node) => {
    const width = Number(node.style?.width) || NODE_WIDTH
    const height = Number(node.style?.height) || estimateNodeHeight(node.data.rows)
    g.setNode(node.id, { width, height })
  })

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target)
  })

  dagre.layout(g)

  return nodes.map((node) => {
    const pos = g.node(node.id)
    const width = Number(node.style?.width) || NODE_WIDTH
    const height = Number(node.style?.height) || estimateNodeHeight(node.data.rows)
    return {
      ...node,
      position: {
        x: pos.x - width / 2,
        y: pos.y - height / 2,
      },
    }
  })
}
