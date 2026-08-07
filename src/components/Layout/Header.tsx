import { cn } from '../../utils/cn'
import type { AppMode } from '../../types'

interface HeaderProps {
  appMode: AppMode
  onModeChange: (mode: AppMode) => void
  onOpenSettings: () => void
  onOpenCommandPalette: () => void
  effectiveTheme: 'dark' | 'light'
  onToggleTheme: () => void
}

const NAV_ITEMS: { mode: AppMode; label: string }[] = [
  { mode: 'workspace', label: 'Format' },
  { mode: 'manipulate', label: 'Manipulate' },
  { mode: 'postman', label: 'Postman' },
  { mode: 'codegen', label: 'Code Gen' },
  { mode: 'compare', label: 'Compare' },
  { mode: 'transform', label: 'Transform' },
  { mode: 'validate', label: 'Validate' },
]

export function Header({ appMode, onModeChange, onOpenSettings, onOpenCommandPalette, effectiveTheme, onToggleTheme }: HeaderProps) {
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
                onClick={() => onModeChange(mode)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  appMode === mode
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
            onClick={onToggleTheme}
            title={effectiveTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={effectiveTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex items-center justify-center w-8 h-8 rounded-md text-zinc-500 bg-white/[0.03] border border-white/5 hover:border-white/10 hover:text-zinc-300 transition-colors"
          >
            {effectiveTheme === 'light' ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden>
                <path fillRule="evenodd" d="M7.455 2.004a.75.75 0 01.26.77 7 7 0 009.958 9.958.75.75 0 011.053-.853A.75.75 0 0018 10.5V10a8 8 0 00-8-8 8.003 8.003 0 00-5.544 2.004z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden>
                <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM10 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 15zM10 7a3 3 0 100 6 3 3 0 000-6zM15.657 5.404a.75.75 0 10-1.06-1.06l-1.061 1.06a.75.75 0 001.06 1.06l1.06-1.06zM6.464 14.596a.75.75 0 10-1.06-1.06l-1.06 1.06a.75.75 0 001.06 1.06l1.06-1.06zM18 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 0118 10zM5 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 015 10zM14.596 15.657a.75.75 0 001.06-1.06l-1.06-1.061a.75.75 0 10-1.06 1.06l1.06 1.06zM5.404 6.464a.75.75 0 001.06-1.06l-1.06-1.06a.75.75 0 10-1.061 1.06l1.06 1.06z" />
              </svg>
            )}
          </button>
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
