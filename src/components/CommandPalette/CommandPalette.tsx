import { useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn'

export interface Command {
  id: string
  label: string
  icon?: string
  shortcut?: string
  action: () => void
  group?: string
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  commands: Command[]
}

export function CommandPalette({ open, onClose, commands }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  )

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelected(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, filtered.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)) }
      if (e.key === 'Enter' && filtered[selected]) {
        e.preventDefault()
        filtered[selected].action()
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, filtered, selected, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg glass rounded-xl shadow-2xl animate-slide-up overflow-hidden">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search commands..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelected(0) }}
          className="w-full px-4 py-3.5 bg-transparent text-sm text-zinc-200 placeholder:text-zinc-600 outline-none border-b border-white/5"
        />
        <div className="max-h-72 overflow-auto py-1">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-sm text-zinc-500 text-center">No commands found</p>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => { cmd.action(); onClose() }}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors',
                  i === selected ? 'bg-indigo-500/15 text-zinc-100' : 'text-zinc-400 hover:bg-white/5'
                )}
              >
                {cmd.icon && <span className="text-base">{cmd.icon}</span>}
                <span className="flex-1">{cmd.label}</span>
                {cmd.shortcut && (
                  <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-500 mono">{cmd.shortcut}</kbd>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
