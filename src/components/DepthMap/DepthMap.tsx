import type { TreeNode } from '../../types'

interface DepthMapProps {
  tree: TreeNode
  selectedId?: string | null
}

function DepthNode({ node, selectedId, isLast = false, prefix = '' }: {
  node: TreeNode
  selectedId?: string | null
  isLast?: boolean
  prefix?: string
}) {
  const hasChildren = node.children && node.children.length > 0
  const connector = isLast ? '└── ' : '├── '
  const isSelected = selectedId === node.id

  return (
    <>
      <div
        className={`mono text-[12px] leading-6 transition-colors ${isSelected ? 'text-indigo-400' : 'text-zinc-400'}`}
      >
        <span className="text-zinc-600">{prefix}{connector}</span>
        <span className={isSelected ? 'text-indigo-300 glow-accent' : ''}>{node.key}</span>
        {node.type !== 'object' && node.type !== 'array' && (
          <span className="text-zinc-600 ml-1">({node.type})</span>
        )}
      </div>
      {hasChildren && node.children!.map((child, i) => {
        const childPrefix = prefix + (isLast ? '    ' : '│   ')
        return (
          <DepthNode
            key={child.id}
            node={child}
            selectedId={selectedId}
            isLast={i === node.children!.length - 1}
            prefix={childPrefix}
          />
        )
      })}
    </>
  )
}

export function DepthMap({ tree, selectedId }: DepthMapProps) {
  return (
    <div className="p-4 overflow-auto h-full animate-fade-in">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">Depth Map</h3>
      <div className="mono text-indigo-400 text-[12px] mb-1">{tree.key}</div>
      {tree.children?.map((child, i) => (
        <DepthNode
          key={child.id}
          node={child}
          selectedId={selectedId}
          isLast={i === tree.children!.length - 1}
          prefix=""
        />
      ))}
    </div>
  )
}
