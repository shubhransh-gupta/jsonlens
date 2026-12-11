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
  { mode: 'contract', label: 'Contracts' },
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
            className={cn(
              'flex items-center justify-center w-8 h-8 rounded-md border transition-colors shrink-0',
              effectiveTheme === 'light'
                ? 'text-zinc-700 bg-zinc-100 border-zinc-200 hover:bg-zinc-200 hover:text-zinc-900'
                : 'text-amber-300 bg-white/[0.03] border-white/10 hover:border-white/20 hover:text-amber-200'
            )}
          >
            {effectiveTheme === 'light' ? (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden>
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 1 0 9.79 9.79z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[18px] h-[18px]" aria-hidden>
                <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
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
        Free Online JSON Formatter, Viewer &amp; Validator
      </h1>
      <p className="mt-1.5 text-sm text-zinc-500 max-w-xl mx-auto leading-relaxed">
        Pretty print, validate, visualize &amp; edit JSON — tree view, diagram graph, diff, minify &amp; API client. 100% private, runs in your browser.
      </p>
    </div>
  )
}
