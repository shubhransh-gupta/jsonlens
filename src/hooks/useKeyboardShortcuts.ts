import { useEffect, useCallback } from 'react'

interface Shortcut {
  key: string
  ctrl?: boolean
  meta?: boolean
  shift?: boolean
  alt?: boolean
  action: () => void
  description: string
}

export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  const handler = useCallback(
    (e: KeyboardEvent) => {
      for (const s of shortcuts) {
        const ctrlOrMeta = s.ctrl || s.meta
        const ctrlMatch = ctrlOrMeta ? (e.ctrlKey || e.metaKey) : !(e.ctrlKey || e.metaKey)
        const shiftMatch = s.shift ? e.shiftKey : !e.shiftKey
        const altMatch = s.alt ? e.altKey : !e.altKey

        if (
          e.key.toLowerCase() === s.key.toLowerCase() &&
          ctrlMatch &&
          shiftMatch &&
          altMatch
        ) {
          e.preventDefault()
          s.action()
          return
        }
      }
    },
    [shortcuts]
  )

  useEffect(() => {
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handler])
}

export const SHORTCUTS = [
  { keys: '⌘ K', description: 'Command palette' },
  { keys: '⌘ Enter', description: 'Format JSON' },
  { keys: '⌘ Shift F', description: 'Minify JSON' },
  { keys: '⌘ Shift C', description: 'Copy formatted JSON' },
  { keys: '⌘ F', description: 'Search in JSON' },
  { keys: '⌘ B', description: 'Toggle tree view' },
  { keys: 'Esc', description: 'Close panel' },
] as const
