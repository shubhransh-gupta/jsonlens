import type { TreeNode } from '../../types'
import { CopyButton } from '../common/CopyButton'

interface NodeInspectorProps {
  node: TreeNode | null
  onClose: () => void
}

export function NodeInspector({ node, onClose }: NodeInspectorProps) {
  if (!node) return null

  const isPrimitive = node.type !== 'object' && node.type !== 'array'
  const valueStr = isPrimitive
    ? node.type === 'string' ? `"${node.value}"` : String(node.value)
    : undefined

  return (
    <div className="glass rounded-lg p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Node Inspector</h3>
        <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-xs">✕</button>
      </div>
      <dl className="space-y-2 text-xs">
        <div className="flex justify-between">
          <dt className="text-zinc-500">Key</dt>
          <dd className="mono text-zinc-300">{node.key}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-zinc-500">Type</dt>
          <dd className="mono text-indigo-400 capitalize">{node.type}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-zinc-500 shrink-0">Path</dt>
          <dd className="mono text-zinc-300 text-right break-all">{node.jsonPath}</dd>
        </div>
        {isPrimitive && valueStr && (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500 shrink-0">Value</dt>
              <dd className="mono text-green-400 text-right break-all">{valueStr}</dd>
            </div>
            {node.type === 'string' && (
              <div className="flex justify-between">
                <dt className="text-zinc-500">Length</dt>
                <dd className="mono text-zinc-300">{(node.value as string).length}</dd>
              </div>
            )}
          </>
        )}
        {!isPrimitive && (
          <div className="flex justify-between">
            <dt className="text-zinc-500">Children</dt>
            <dd className="mono text-zinc-300">{node.children?.length ?? 0}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-zinc-500">Depth</dt>
          <dd className="mono text-zinc-300">{node.depth}</dd>
        </div>
      </dl>
      <div className="mt-3 pt-3 border-t border-white/5 flex gap-2">
        <CopyButton text={node.jsonPath} label="Copy Path" />
        {isPrimitive && valueStr && <CopyButton text={valueStr} label="Copy Value" />}
      </div>
    </div>
  )
}
