import { useState } from 'react'
import type { JsonValue } from '../../types'
import { getAtPath, canDeleteNode, setValueAtPath, parsePrimitiveInput, deleteAtPath, addKeyAtPath, addArrayItemAtPath } from '../../manipulation/jsonManipulator'
import { Button } from '../common/Button'

interface GraphEditPanelProps {
  nodePath: string
  nodeTitle: string
  data: JsonValue
  onUpdate: (next: JsonValue) => void
  onClose: () => void
}

export function GraphEditPanel({ nodePath, nodeTitle, data, onUpdate, onClose }: GraphEditPanelProps) {
  const [newKey, setNewKey] = useState('')
  const [newValue, setNewValue] = useState('""')
  const [editPath, setEditPath] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const nodeValue = getAtPath(data, nodePath)
  const isObject = nodeValue !== null && typeof nodeValue === 'object' && !Array.isArray(nodeValue)
  const isArray = Array.isArray(nodeValue)

  const startEdit = (path: string, current: JsonValue) => {
    setEditPath(path)
    setEditValue(typeof current === 'string' ? current : JSON.stringify(current))
  }

  const commitEdit = () => {
    if (!editPath) return
    let parsed: JsonValue
    try {
      parsed = JSON.parse(editValue)
    } catch {
      parsed = parsePrimitiveInput(editValue)
    }
    onUpdate(setValueAtPath(data, editPath, parsed))
    setEditPath(null)
  }

  const handleDelete = (path: string) => {
    onUpdate(deleteAtPath(data, path))
  }

  const handleAddKey = () => {
    if (!newKey.trim() || !isObject) return
    let parsed: JsonValue
    try {
      parsed = JSON.parse(newValue)
    } catch {
      parsed = parsePrimitiveInput(newValue)
    }
    onUpdate(addKeyAtPath(data, nodePath, newKey.trim(), parsed))
    setNewKey('')
    setNewValue('""')
  }

  const handleAddArrayItem = () => {
    if (!isArray) return
    onUpdate(addArrayItemAtPath(data, nodePath, {}))
  }

  const handleAddChildObject = () => {
    if (!isObject) return
    const key = newKey.trim() || 'newKey'
    onUpdate(addKeyAtPath(data, nodePath, key, {}))
    setNewKey('')
  }

  const entries: { key: string; path: string; value: JsonValue }[] = []
  if (isObject) {
    Object.entries(nodeValue as Record<string, JsonValue>).forEach(([k, v]) => {
      entries.push({ key: k, path: nodePath === 'root' ? k : `${nodePath}.${k}`, value: v })
    })
  } else if (isArray) {
    nodeValue.forEach((v, i) => {
      entries.push({ key: `[${i}]`, path: `${nodePath}[${i}]`, value: v })
    })
  }

  return (
    <div className="absolute bottom-3 right-3 z-10 w-72 glass rounded-xl border border-white/10 shadow-xl animate-fade-in">
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Edit node</p>
          <p className="text-sm font-medium text-zinc-200 truncate">{nodeTitle}</p>
        </div>
        <button type="button" onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-xs px-1">✕</button>
      </div>

      <div className="max-h-48 overflow-auto p-2 space-y-1">
        {entries.length === 0 && (
          <p className="text-xs text-zinc-500 italic px-1 py-2">No properties yet</p>
        )}
        {entries.map(({ key, path, value }) => (
          <div key={path} className="flex items-center gap-1 group">
            {editPath === path ? (
              <>
                <input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && commitEdit()}
                  className="flex-1 px-2 py-1 rounded bg-white/[0.06] border border-indigo-500/40 text-xs font-mono text-zinc-200 outline-none"
                  autoFocus
                />
                <Button size="sm" variant="accent" onClick={commitEdit}>Save</Button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => startEdit(path, value)}
                  className="flex-1 text-left px-2 py-1 rounded text-xs font-mono hover:bg-white/[0.06] truncate"
                >
                  <span className="text-indigo-400">{key}</span>
                  <span className="text-zinc-600">: </span>
                  <span className="text-zinc-400">
                    {value !== null && typeof value === 'object'
                      ? Array.isArray(value) ? `[${value.length}]` : '{…}'
                      : JSON.stringify(value)}
                  </span>
                </button>
                {canDeleteNode(path) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(path)}
                    className="opacity-0 group-hover:opacity-100 px-1.5 text-red-400 hover:text-red-300 text-xs"
                    title="Delete"
                  >
                    ✕
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="p-2 border-t border-white/10 space-y-2">
        {isObject && (
          <>
            <div className="flex gap-1">
              <input
                placeholder="Key"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="w-1/3 px-2 py-1.5 rounded bg-white/[0.06] border border-white/10 text-xs font-mono outline-none focus:border-indigo-500/50"
              />
              <input
                placeholder='Value e.g. "text" or 42'
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="flex-1 px-2 py-1.5 rounded bg-white/[0.06] border border-white/10 text-xs font-mono outline-none focus:border-indigo-500/50"
              />
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="accent" onClick={handleAddKey} disabled={!newKey.trim()}>
                + Add property
              </Button>
              <Button size="sm" onClick={handleAddChildObject}>
                + Add object
              </Button>
            </div>
          </>
        )}
        {isArray && (
          <div className="flex gap-1">
            <Button size="sm" variant="accent" onClick={handleAddArrayItem}>
              + Add array item
            </Button>
          </div>
        )}
        {!isObject && !isArray && nodePath !== 'root' && (
          <p className="text-[10px] text-zinc-500 px-1">Click a value row above to edit this primitive.</p>
        )}
      </div>
    </div>
  )
}
