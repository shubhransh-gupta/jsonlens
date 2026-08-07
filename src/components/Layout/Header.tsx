import { cn } from '../../utils/cn'
import type { AppMode } from '../../types'

interface HeaderProps {
  appMode: AppMode
  onModeChange: (mode: AppMode) => void
  onOpenSettings: () => void
  onOpenCommandPalette: () => void
}

const NAV_ITEMS: { mode: AppMode; label: string }[] = [
  { mode: 'workspace', label: 'Format' },
  { mode: 'workspace', label: 'Tree' },
  { mode: 'compare', label: 'Compare' },
  { mode: 'transform', label: 'Transform' },
  { mode: 'validate', label: 'Validate' },
]

export function Header({ appMode, onModeChange, onOpenSettings, onOpenCommandPalette }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 glass border-b border-white/5">
      <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onModeChange('workspace')}
            className="flex items-center gap-2 group"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mono text-indigo-400 text-xs font-bold group-hover:glow-accent transition-shadow">
              {'{ }'}
            </div>
            <span className="font-semibold text-zinc-100 tracking-tight">JSONLens</span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(({ mode, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => onModeChange(mode === 'workspace' && label !== 'Format' ? 'workspace' : mode)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  (appMode === mode || (mode === 'workspace' && appMode === 'workspace'))
                    ? 'text-zinc-200 bg-white/5'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.03]'
                )}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-zinc-500 bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors"
          >
            <span>Search</span>
            <kbd className="mono text-[10px] px-1 py-0.5 rounded bg-white/5">⌘K</kbd>
          </button>
          <a
            href="https://github.com/shubhransh-gupta/jsonlens"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-md text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
          >
            GitHub
          </a>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-2.5 py-1.5 rounded-md text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
          >
            Settings
          </button>
        </div>
      </div>
    </header>
  )
}

export function Hero() {
  return (
    <div className="text-center py-6 px-4 animate-fade-in">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100">
        JSON, but actually readable.
      </h1>
      <p className="mt-1.5 text-sm text-zinc-500">
        A fast, private JSON playground for developers.
      </p>
    </div>
  )
}
