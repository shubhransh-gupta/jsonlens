import { useState, useMemo } from 'react'
import { diffJson, diffToText } from '../../diff/jsonDiff'
import { parseJson } from '../../parser/jsonParser'
import { CopyButton } from '../common/CopyButton'
import { Button } from '../common/Button'
import { JsonEditor } from '../Editor/JsonEditor'

export function CompareView() {
  const [leftInput, setLeftInput] = useState('{\n  "name": "John",\n  "age": 28\n}')
  const [rightInput, setRightInput] = useState('{\n  "name": "John",\n  "age": 29,\n  "city": "Bangalore"\n}')

  const leftResult = useMemo(() => parseJson(leftInput), [leftInput])
  const rightResult = useMemo(() => parseJson(rightInput), [rightInput])

  const diff = useMemo(() => {
    if (!leftResult.valid || !rightResult.valid) return []
    return diffJson(leftResult.data, rightResult.data)
  }, [leftResult, rightResult])

  const changes = diff.filter((d) => d.type !== 'unchanged')
  const diffText = diffToText(diff)

  return (
    <div className="flex flex-col h-full animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 flex-1 min-h-0 p-4">
        <div className="flex flex-col min-h-[200px] glass rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-white/5 text-xs font-medium text-zinc-500">JSON A</div>
          <div className="flex-1 min-h-0">
            <JsonEditor value={leftInput} onChange={setLeftInput} error={leftResult.error} />
          </div>
        </div>
        <div className="flex flex-col min-h-[200px] glass rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-white/5 text-xs font-medium text-zinc-500">JSON B</div>
          <div className="flex-1 min-h-0">
            <JsonEditor value={rightInput} onChange={setRightInput} error={rightResult.error} />
          </div>
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="glass rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Diff Results</h3>
            <div className="flex gap-2">
              <span className="text-xs text-green-400">🟢 {changes.filter((c) => c.type === 'added').length} added</span>
              <span className="text-xs text-red-400">🔴 {changes.filter((c) => c.type === 'removed').length} removed</span>
              <span className="text-xs text-yellow-400">🟡 {changes.filter((c) => c.type === 'changed').length} changed</span>
            </div>
          </div>
          {changes.length === 0 ? (
            <p className="text-xs text-zinc-500">No differences found</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-auto mono text-xs">
              {changes.map((entry, i) => (
                <div
                  key={i}
                  className={
                    entry.type === 'added' ? 'text-green-400' :
                    entry.type === 'removed' ? 'text-red-400' :
                    'text-yellow-400'
                  }
                >
                  {entry.type === 'added' && '+ '}
                  {entry.type === 'removed' && '- '}
                  {entry.type === 'changed' && '~ '}
                  <span className="text-zinc-500">{entry.path}</span>
                  {entry.left && <span className="text-red-400/70"> {entry.left}</span>}
                  {entry.right && <span className="text-green-400/70"> → {entry.right}</span>}
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <CopyButton text={diffText} label="Copy Diff" />
            <Button onClick={() => { setLeftInput(rightInput) }}>Use B as A</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
