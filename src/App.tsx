import { useState, useCallback, useMemo } from 'react'
import { Header, Hero } from './components/Layout/Header'
import { Footer } from './components/Layout/Footer'
import { SeoSection } from './components/Layout/SeoSection'
import { Workspace } from './components/Layout/Workspace'
import { CommandPalette, type Command } from './components/CommandPalette/CommandPalette'
import { SettingsPanel } from './components/Settings/SettingsPanel'
import { useJsonState } from './hooks/useJsonState'
import { useKeyboardShortcuts, SHORTCUTS } from './hooks/useKeyboardShortcuts'
import { copyToClipboard } from './utils/clipboard'
import { downloadFile } from './utils/download'
import type { AppMode } from './types'

function App() {
  const jsonState = useJsonState()
  const [appMode, setAppMode] = useState<AppMode>('workspace')
  const [commandOpen, setCommandOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  const handleFormat = useCallback(() => {
    if (jsonState.parseResult.valid && jsonState.parseResult.data !== null) {
      jsonState.setInput(jsonState.formatOutput(jsonState.parseResult.data))
    }
  }, [jsonState])

  const handleMinify = useCallback(() => {
    if (jsonState.parseResult.valid && jsonState.parseResult.data !== null) {
      jsonState.setInput(JSON.stringify(jsonState.parseResult.data))
    }
  }, [jsonState])

  const handleToggleTheme = useCallback(() => {
    jsonState.updateSettings({
      theme: jsonState.effectiveTheme === 'light' ? 'dark' : 'light',
    })
  }, [jsonState])

  const commands: Command[] = useMemo(() => [
    { id: 'format', label: 'Format JSON', icon: '✨', shortcut: '⌘↵', action: handleFormat },
    { id: 'minify', label: 'Minify JSON', icon: '↔', shortcut: '⌘⇧F', action: handleMinify },
    { id: 'diagram', label: 'Open Diagram View', icon: '🔗', action: () => jsonState.setViewMode('diagram') },
    { id: 'tree', label: 'Open Tree View', icon: '🌳', action: () => jsonState.setViewMode('tree') },
    { id: 'table', label: 'Open Table View', icon: '📊', action: () => jsonState.setViewMode('table') },
    { id: 'pretty', label: 'Open Pretty View', icon: '✨', action: () => jsonState.setViewMode('pretty') },
    { id: 'manipulate', label: 'Visual JSON Editor', icon: '✏', action: () => setAppMode('manipulate') },
    { id: 'postman', label: 'Postman', icon: '⚡', action: () => setAppMode('postman') },
    { id: 'codegen', label: 'Request Code Generator', icon: '📝', action: () => setAppMode('codegen') },
    { id: 'compare', label: 'Compare JSON', icon: '⚖', action: () => setAppMode('compare') },
    { id: 'transform', label: 'Transform Tools', icon: '🔧', action: () => setAppMode('transform') },
    { id: 'validate', label: 'Validate JSON', icon: '✓', action: () => setAppMode('validate') },
    {
      id: 'copy',
      label: 'Copy JSON',
      icon: '📋',
      shortcut: '⌘⇧C',
      action: () => {
        const text = jsonState.parseResult.valid && jsonState.parseResult.data
          ? jsonState.formatOutput(jsonState.parseResult.data)
          : jsonState.input
        copyToClipboard(text)
      },
    },
    {
      id: 'download',
      label: 'Download JSON',
      icon: '↓',
      action: () => {
        const content = jsonState.parseResult.valid && jsonState.parseResult.data
          ? jsonState.formatOutput(jsonState.parseResult.data)
          : jsonState.input
        downloadFile(content, 'data.json')
      },
    },
    { id: 'clear', label: 'Clear', icon: '🧹', action: () => jsonState.setInput('') },
    { id: 'settings', label: 'Settings', icon: '⚙', action: () => setSettingsOpen(true) },
    { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: '⌨', action: () => setShortcutsOpen(true) },
  ], [jsonState, handleFormat, handleMinify])

  useKeyboardShortcuts([
    { key: 'k', meta: true, action: () => setCommandOpen(true), description: 'Command palette' },
    { key: 'Enter', meta: true, action: handleFormat, description: 'Format JSON' },
    { key: 'f', meta: true, shift: true, action: handleMinify, description: 'Minify JSON' },
    {
      key: 'c',
      meta: true,
      shift: true,
      action: () => {
        const text = jsonState.parseResult.valid && jsonState.parseResult.data
          ? jsonState.formatOutput(jsonState.parseResult.data)
          : jsonState.input
        copyToClipboard(text)
      },
      description: 'Copy JSON',
    },
    { key: 'b', meta: true, action: () => jsonState.setViewMode('tree'), description: 'Tree view' },
    { key: 'Escape', action: () => { setCommandOpen(false); setSettingsOpen(false); setShortcutsOpen(false) }, description: 'Close' },
  ])

  return (
    <div className="min-h-screen gradient-bg flex flex-col">
      <Header
        appMode={appMode}
        onModeChange={setAppMode}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCommandPalette={() => setCommandOpen(true)}
        effectiveTheme={jsonState.effectiveTheme}
        onToggleTheme={handleToggleTheme}
      />

      {appMode === 'workspace' && <Hero />}
      {appMode === 'manipulate' && (
        <div className="text-center py-4 px-4 animate-fade-in">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-100">
            Visual JSON manipulation
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Delete, rename, filter, flatten — then convert to any format.
          </p>
        </div>
      )}
      {appMode === 'postman' && (
        <div className="text-center py-4 px-4 animate-fade-in">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-100">
            Postman, built into JSONLens.
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Send requests, edit headers & body, import cURL — then visualize the JSON response.
          </p>
        </div>
      )}
      {appMode === 'codegen' && (
        <div className="text-center py-4 px-4 animate-fade-in">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-100">
            Request Code Generator
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Generate cURL, Swift, JavaScript, Python, Kotlin, Dart, and Go — no network calls.
          </p>
        </div>
      )}

      <main className="flex-1">
        <Workspace state={jsonState} appMode={appMode} onAppModeChange={setAppMode} />
      </main>

      <Footer />
      {appMode === 'workspace' && <SeoSection />}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        commands={commands}
      />

      {settingsOpen && (
        <SettingsPanel
          settings={jsonState.settings}
          onUpdate={jsonState.updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShortcutsOpen(false)} />
          <div className="relative w-full max-w-sm glass rounded-xl p-6 animate-slide-up">
            <h2 className="text-lg font-semibold text-zinc-200 mb-4">Keyboard Shortcuts</h2>
            <dl className="space-y-2">
              {SHORTCUTS.map(({ keys, description }) => (
                <div key={keys} className="flex justify-between text-sm">
                  <dt className="text-zinc-400">{description}</dt>
                  <dd className="mono text-zinc-500 text-xs">{keys}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
