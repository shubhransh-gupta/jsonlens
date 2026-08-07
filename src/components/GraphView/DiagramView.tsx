import { useMemo, useCallback, useEffect, useState, useRef } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { JsonValue } from '../../types'
import { jsonToGraph, type JsonGraphNodeData } from '../../graph/jsonToGraph'
import { layoutGraph } from '../../graph/layoutGraph'
import { JsonGraphNode } from './JsonGraphNode'
import { GraphEditPanel } from './GraphEditPanel'
import { Button } from '../common/Button'
import { cn } from '../../utils/cn'

const nodeTypes = { jsonNode: JsonGraphNode }

interface DiagramViewProps {
  data: JsonValue
  onChange: (data: JsonValue) => void
  theme?: 'dark' | 'light'
}

function mergeGraphNodes(
  incoming: Node<JsonGraphNodeData>[],
  previous: Node<JsonGraphNodeData>[]
): Node<JsonGraphNodeData>[] {
  const prevMap = new Map(previous.map((n) => [n.id, n]))
  return incoming.map((node) => {
    const existing = prevMap.get(node.id)
    if (!existing) return node
    return {
      ...node,
      position: existing.position,
      width: existing.width,
      height: existing.height,
      dragHandle: existing.dragHandle ?? node.dragHandle,
      style: {
        ...node.style,
        width: existing.style?.width ?? node.style?.width,
        height: existing.style?.height ?? node.style?.height,
      },
    }
  })
}

function DiagramFlow({ data, onChange, theme = 'light' }: DiagramViewProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [selectedTitle, setSelectedTitle] = useState('')
  const initialFitDone = useRef(false)
  const { fitView } = useReactFlow()

  const graph = useMemo(() => {
    const { nodes, edges, truncated } = jsonToGraph(data)
    const laid = layoutGraph(nodes, edges, 'LR')
    return { nodes: laid, edges, truncated }
  }, [data])

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges)

  useEffect(() => {
    setNodes((prev) => mergeGraphNodes(graph.nodes, prev))
    setEdges(graph.edges)
  }, [graph.nodes, graph.edges, setNodes, setEdges])

  useEffect(() => {
    if (!initialFitDone.current && nodes.length > 0) {
      const t = setTimeout(() => {
        fitView({ padding: 0.2 })
        initialFitDone.current = true
      }, 80)
      return () => clearTimeout(t)
    }
  }, [nodes.length, fitView])

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node<JsonGraphNodeData>) => {
    setSelectedPath(node.data.path)
    setSelectedTitle(node.data.title)
  }, [])

  const onPaneClick = useCallback(() => {
    setSelectedPath(null)
  }, [])

  const handleAutoLayout = useCallback(() => {
    setNodes((current) => {
      const laid = layoutGraph(current, edges, 'LR')
      setTimeout(() => fitView({ padding: 0.2 }), 50)
      return laid
    })
  }, [edges, fitView, setNodes])

  const isDark = theme === 'dark'

  return (
    <div className={cn('relative w-full h-full min-h-[360px]', isDark ? 'diagram-dark' : 'diagram-light')}>
      {graph.truncated && (
        <div className="absolute top-2 left-2 right-28 z-10 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          Graph truncated — too many nodes. Simplify JSON or use Tree view for large payloads.
        </div>
      )}

      <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
        <Button size="sm" onClick={handleAutoLayout}>Auto layout</Button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        nodesDraggable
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

      <div className="absolute bottom-2 left-2 z-10 px-2 py-1 rounded-md bg-white/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700 text-[10px] text-zinc-500">
        Drag header to move • Select node to resize • Click to edit
      </div>
    </div>
  )
}

export function DiagramView(props: DiagramViewProps) {
  return (
    <ReactFlowProvider>
      <DiagramFlow {...props} />
    </ReactFlowProvider>
  )
}
