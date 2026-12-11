import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { Header, Hero } from './components/Layout/Header'
import { Footer } from './components/Layout/Footer'
import { Workspace } from './components/Layout/Workspace'
import { ContractStudio } from './components/ContractStudio/ContractStudio'
import { SeasonalBackdrop } from './themes/seasonal/SeasonalBackdrop'
import { CommandPalette, type Command } from './components/CommandPalette/CommandPalette'
import { SettingsPanel } from './components/Settings/SettingsPanel'
import { useJsonState } from './hooks/useJsonState'
import { useKeyboardShortcuts, SHORTCUTS } from './hooks/useKeyboardShortcuts'
import { copyToClipboard } from './utils/clipboard'
import { downloadFile } from './utils/download'
import { ContractNodeContext } from './contracts/ContractNodeContext'
import {
  checkContractUpdate,
  generateContractId,
  loadContractReview,
  saveContractReview,
} from './contracts/storage'
import type {
  ContractReviewDocument,
  ContractSaveResult,
  RetentionHours,
} from './contracts/types'
import type { AppMode } from './types'

function App() {
  const jsonState = useJsonState()
  const [appMode, setAppMode] = useState<AppMode>('workspace')
  const [commandOpen, setCommandOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  const [contractDoc, setContractDoc] = useState<ContractReviewDocument>(() => {
    const now = new Date().toISOString()
    return {
      id: generateContractId(),
      title: '',
      payloadText: jsonState.input,
      comments: [],
      pinnedPaths: [],
      createdAt: now,
      updatedAt: now,
    }
  })
  const [isCloudBacked, setIsCloudBacked] = useState(false)
  const [isSavingContract, setIsSavingContract] = useState(false)
  const [lastSaveResult, setLastSaveResult] = useState<ContractSaveResult | null>(null)
  const [focusedCommentPath, setFocusedCommentPath] = useState<string | null>(null)
  const [contractBanner, setContractBanner] = useState<{
    type: 'info' | 'warning' | 'error'
    text: string
  } | null>(null)

  const contractStateRef = useRef({
    contractDoc,
    isCloudBacked,
    isSavingContract,
    input: jsonState.input,
  })
  contractStateRef.current = {
    contractDoc,
    isCloudBacked,
    isSavingContract,
    input: jsonState.input,
  }

  // Keep contractDoc.payloadText synced with workspace input
  useEffect(() => {
    setContractDoc((prev) =>
      prev.payloadText === jsonState.input ? prev : { ...prev, payloadText: jsonState.input }
    )
  }, [jsonState.input])

  // Load ?review=<id> on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const reviewId = params.get('review')
    if (!reviewId) return

    let cancelled = false
    loadContractReview(reviewId).then((res) => {
      if (cancelled) return
      if (res.status === 'ok') {
        setContractDoc(res.document)
        jsonState.setInput(res.document.payloadText)
        setIsCloudBacked(true)
        setAppMode('contract')
        setContractBanner({
          type: 'info',
          text: `Loaded shared contract "${res.document.title}".`,
        })
      } else if (res.status === 'expired') {
        setContractBanner({
          type: 'warning',
          text: 'This shared contract review has expired (retention limit reached).',
        })
      } else {
        setContractBanner({
          type: 'error',
          text: `Shared contract review "${reviewId}" was not found.`,
        })
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Live sync-on-save polling when cloud-backed
  useEffect(() => {
    if (!isCloudBacked) return
    let cancelled = false
    let inFlight = false

    const poll = async () => {
      if (cancelled || inFlight) return
      if (document.visibilityState === 'hidden') return
      const cur = contractStateRef.current
      if (!cur.isCloudBacked || cur.isSavingContract) return

      inFlight = true
      try {
        const res = await checkContractUpdate(cur.contractDoc.id, cur.contractDoc.updatedAt)
        if (cancelled) return
        if (res.status === 'updated') {
          const latest = contractStateRef.current
          if (
            !latest.isSavingContract &&
            res.document.id === latest.contractDoc.id &&
            res.document.updatedAt !== latest.contractDoc.updatedAt
          ) {
            setContractDoc(res.document)
            if (res.document.payloadText !== latest.input) {
              jsonState.setInput(res.document.payloadText)
            }
            setContractBanner({ type: 'info', text: 'Updated from cloud.' })
          }
        } else if (res.status === 'expired') {
          setIsCloudBacked(false)
        }
      } finally {
        inFlight = false
      }
    }

    const timer = setInterval(poll, 3000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void poll()
    }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [isCloudBacked, jsonState])

  const handleSaveContract = useCallback(
    async (ttlHours: RetentionHours): Promise<ContractSaveResult | null> => {
      setIsSavingContract(true)
      try {
        const docToSave: ContractReviewDocument = {
          ...contractDoc,
          payloadText: jsonState.input,
        }
        const res = await saveContractReview(docToSave, ttlHours)
        setLastSaveResult(res)
        if (res.source === 'cloud') {
          setIsCloudBacked(true)
          setContractDoc((prev) => ({
            ...prev,
            expiresAt: res.expiresAt ?? prev.expiresAt,
            ttlHours: res.ttlHours ?? ttlHours,
          }))
        }
        return res
      } finally {
        setIsSavingContract(false)
      }
    },
    [contractDoc, jsonState.input]
  )

  const handleTogglePin = useCallback((path: string) => {
    setContractDoc((prev) => {
      const exists = prev.pinnedPaths.includes(path)
      return {
        ...prev,
        pinnedPaths: exists
          ? prev.pinnedPaths.filter((p) => p !== path)
          : [...prev.pinnedPaths, path],
        updatedAt: new Date().toISOString(),
      }
    })
  }, [])

  const handleOpenComment = useCallback((path: string) => {
    setFocusedCommentPath(path)
    setAppMode('contract')
  }, [])

  const contractNodeContextValue = useMemo(() => {
    const pinnedPaths = new Set(contractDoc.pinnedPaths)
    const commentCounts = new Map<string, number>()
    for (const c of contractDoc.comments) {
      if (c.status === 'open') {
        commentCounts.set(c.path, (commentCounts.get(c.path) ?? 0) + 1)
      }
    }
    return {
      pinnedPaths,
      commentCounts,
      onTogglePin: handleTogglePin,
      onOpenComment: handleOpenComment,
    }
  }, [contractDoc.pinnedPaths, contractDoc.comments, handleTogglePin, handleOpenComment])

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
    { id: 'contract', label: 'API Contract Studio', icon: '📜', action: () => setAppMode('contract') },
    { id: 'manipulate', label: 'Visual JSON Editor', icon: '✏', action: () => setAppMode('manipulate') },
    { id: 'postman', label: 'Postman', icon: '⚡', action: () => setAppMode('postman') },
    { id: 'codegen', label: 'Request Code Generator', icon: '📝', action: () => setAppMode('codegen') },
    { id: 'compare', label: 'Compare JSON', icon: '⚖', action: () => setAppMode('compare') },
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
    <div className="relative min-h-screen gradient-bg flex flex-col">
      <SeasonalBackdrop effectiveTheme={jsonState.effectiveTheme} />
      <div className="relative z-10 flex-1 flex flex-col">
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

      {contractBanner && (
        <div
          role="status"
          className="max-w-[1600px] mx-auto w-full px-4 pt-3"
        >
          <div
            className={
              contractBanner.type === 'error'
                ? 'px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center justify-between'
                : contractBanner.type === 'warning'
                  ? 'px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between'
                  : 'px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-center justify-between'
            }
          >
            <span>{contractBanner.text}</span>
            <button
              type="button"
              onClick={() => setContractBanner(null)}
              className="ml-3 text-zinc-400 hover:text-zinc-200"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <ContractNodeContext.Provider value={contractNodeContextValue}>
          <Workspace
            state={jsonState}
            appMode={appMode}
            onAppModeChange={setAppMode}
            contractStudioNode={
              <ContractStudio
                contractDoc={contractDoc}
                parsedData={jsonState.parseResult.valid ? jsonState.parseResult.data : null}
                lastSaveResult={lastSaveResult}
                isSaving={isSavingContract}
                focusedCommentPath={focusedCommentPath}
                onClearFocusedCommentPath={() => setFocusedCommentPath(null)}
                onUpdateContract={setContractDoc}
                onSaveContract={handleSaveContract}
                onLoadIntoCanvas={(jsonText) => {
                  jsonState.setInput(jsonText)
                  setAppMode('workspace')
                }}
                onImportContract={(imported) => {
                  setContractDoc(imported)
                  jsonState.setInput(imported.payloadText)
                  setIsCloudBacked(false)
                }}
              />
            }
          />
        </ContractNodeContext.Provider>
      </main>

        <Footer />
      </div>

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
