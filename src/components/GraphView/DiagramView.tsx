import { useMemo, useCallback, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { JsonValue } from '../../types'
import { jsonToGraph, type JsonGraphNodeData } from '../../graph/jsonToGraph'
import { layoutGraph } from '../../graph/layoutGraph'
import { JsonGraphNode } from './JsonGraphNode'
import { GraphEditPanel } from './GraphEditPanel'
import { cn } from '../../utils/cn'

const nodeTypes = { jsonNode: JsonGraphNode }

interface DiagramViewProps {
  data: JsonValue
  onChange: (data: JsonValue) => void
  theme?: 'dark' | 'light'
}

export function DiagramView({ data, onChange, theme = 'dark' }: DiagramViewProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [selectedTitle, setSelectedTitle] = useState('')

  const graph = useMemo(() => {
    const { nodes, edges, truncated } = jsonToGraph(data)
    const laid = layoutGraph(nodes, edges, 'LR')
    return { nodes: laid, edges, truncated }
  }, [data])

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges)

  useEffect(() => {
    setNodes(graph.nodes)
    setEdges(graph.edges)
  }, [graph.nodes, graph.edges, setNodes, setEdges])

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node<JsonGraphNodeData>) => {
    setSelectedPath(node.data.path)
    setSelectedTitle(node.data.title)
  }, [])

  const onPaneClick = useCallback(() => {
    setSelectedPath(null)
  }, [])

  const isDark = theme === 'dark'

  return (
    <div className={cn('relative w-full h-full min-h-[360px]', isDark ? 'diagram-dark' : 'diagram-light')}>
      {graph.truncated && (
        <div className="absolute top-2 left-2 right-2 z-10 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          Graph truncated — too many nodes. Simplify JSON or use Tree view for large payloads.
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="bg-zinc-100 dark:bg-zinc-950"
      >
        <Background gap={16} size={1} color={isDark ? '#27272a' : '#e4e4e7'} />
        <Controls className="!bg-white dark:!bg-zinc-900 !border-zinc-200 dark:!border-zinc-700 !shadow-md" />
        <MiniMap
          nodeColor={() => (isDark ? '#6366f1' : '#818cf8')}
          maskColor={isDark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)'}
          className="!bg-white dark:!bg-zinc-900 !border-zinc-200 dark:!border-zinc-700"
        />
      </ReactFlow>

      {selectedPath && (
        <GraphEditPanel
          nodePath={selectedPath}
          nodeTitle={selectedTitle}
          data={data}
          onUpdate={onChange}
          onClose={() => setSelectedPath(null)}
        />
      )}

      <div className="absolute top-2 right-2 z-10 px-2 py-1 rounded-md bg-white/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700 text-[10px] text-zinc-500">
        Click a node to edit • Add properties & array items
      </div>
    </div>
  )
}
