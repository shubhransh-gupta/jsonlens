import { useState, useMemo, useEffect, useRef, type ChangeEvent } from 'react'
import type { JsonValue } from '../../types'
import type {
  ContractComment,
  ContractReviewDocument,
  ContractSaveResult,
  RetentionHours,
} from '../../contracts/types'
import { generateContractCode, type GeneratorTarget } from '../../contracts/generators'
import { diffContracts, summarizeContractDiff } from '../../contracts/diff'
import { generateMockPayload } from '../../contracts/mockGenerator'
import { exportContractMarkdown } from '../../contracts/checklistExport'
import {
  exportContractJson,
  isValidContractTitle,
  parseImportedContract,
} from '../../contracts/storage'
import { Button } from '../common/Button'
import { CopyButton } from '../common/CopyButton'
import { downloadFile } from '../../utils/download'
import { cn } from '../../utils/cn'

export type ContractStudioTab = 'review' | 'diff' | 'generators' | 'mock'

interface ContractStudioProps {
  contractDoc: ContractReviewDocument
  parsedData: JsonValue | null
  lastSaveResult: ContractSaveResult | null
  isSaving: boolean
  focusedCommentPath: string | null
  onClearFocusedCommentPath: () => void
  onUpdateContract: (updater: (prev: ContractReviewDocument) => ContractReviewDocument) => void
  onSaveContract: (ttlHours: RetentionHours) => Promise<ContractSaveResult | null>
  onLoadIntoCanvas: (jsonText: string) => void
  onImportContract: (doc: ContractReviewDocument) => void
}

const GENERATOR_TABS: { id: GeneratorTarget; label: string; ext: string }[] = [
  { id: 'openapi', label: 'OpenAPI 3.1', ext: 'openapi.yaml' },
  { id: 'typescript-zod', label: 'TypeScript + Zod', ext: 'contract.ts' },
  { id: 'pydantic', label: 'Pydantic v2', ext: 'contract.py' },
  { id: 'go', label: 'Go Struct', ext: 'contract.go' },
  { id: 'swift', label: 'Swift Codable', ext: 'Contract.swift' },
]

function formatExpiryLabel(expiresAt?: string): string | null {
  if (!expiresAt) return null
  const date = new Date(expiresAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function ContractStudio({
  contractDoc,
  parsedData,
  lastSaveResult,
  isSaving,
  focusedCommentPath,
  onClearFocusedCommentPath,
  onUpdateContract,
  onSaveContract,
  onLoadIntoCanvas,
  onImportContract,
}: ContractStudioProps) {
  const [activeTab, setActiveTab] = useState<ContractStudioTab>('review')
  const [ttlHours, setTtlHours] = useState<RetentionHours>(
    contractDoc.ttlHours === 168 ? 168 : 48
  )
  const [titleError, setTitleError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // Review tab: comment form
  const [commentPath, setCommentPath] = useState(focusedCommentPath || '$')
  const [commentAuthor, setCommentAuthor] = useState('Reviewer')
  const [commentNote, setCommentNote] = useState('')
  const [commentFilter, setCommentFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const commentNoteRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  // Diff tab
  const [v1Text, setV1Text] = useState(contractDoc.payloadText)
  const [v2Text, setV2Text] = useState(contractDoc.v2PayloadText ?? contractDoc.payloadText)

  // Generator tab
  const [genTarget, setGenTarget] = useState<GeneratorTarget>('openapi')

  // Mock tab
  const [mockMode, setMockMode] = useState<'realistic' | 'edge'>('realistic')

  useEffect(() => {
    setV1Text(contractDoc.payloadText)
  }, [contractDoc.payloadText])

  useEffect(() => {
    if (contractDoc.v2PayloadText !== undefined) {
      setV2Text(contractDoc.v2PayloadText)
    }
  }, [contractDoc.v2PayloadText])

  useEffect(() => {
    if (focusedCommentPath) {
      setActiveTab('review')
      setCommentPath(focusedCommentPath)
      commentNoteRef.current?.focus()
      onClearFocusedCommentPath()
    }
  }, [focusedCommentPath, onClearFocusedCommentPath])

  const hasValidTitle = isValidContractTitle(contractDoc.title)
  const shareUrl =
    lastSaveResult?.url ??
    (hasValidTitle && contractDoc.expiresAt
      ? `${typeof window !== 'undefined' ? window.location.origin : 'https://jsonlenses.vercel.app'}/?review=${encodeURIComponent(contractDoc.id)}`
      : null)

  const handleSaveAndShare = async () => {
    if (!isValidContractTitle(contractDoc.title)) {
      setTitleError('Please enter a descriptive contract name (not empty or "Untitled").')
      return
    }
    setTitleError(null)
    const res = await onSaveContract(ttlHours)
    if (res?.source === 'cloud') {
      setStatusMessage(`Saved to cloud (${res.ttlHours ?? ttlHours}h retention).`)
    } else if (res?.source === 'local') {
      setStatusMessage(res.warning ?? 'Saved locally only.')
    }
  }

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault()
    const note = commentNote.trim()
    if (!note) return
    const newComment: ContractComment = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      path: commentPath.trim() || '$',
      author: commentAuthor.trim() || 'Reviewer',
      note,
      status: 'open',
      createdAt: new Date().toISOString(),
    }
    onUpdateContract((prev) => ({
      ...prev,
      comments: [newComment, ...prev.comments],
      updatedAt: new Date().toISOString(),
    }))
    setCommentNote('')
  }

  const toggleCommentStatus = (id: string) => {
    onUpdateContract((prev) => ({
      ...prev,
      comments: prev.comments.map((c) =>
        c.id === id ? { ...c, status: c.status === 'open' ? 'resolved' : 'open' } : c
      ),
      updatedAt: new Date().toISOString(),
    }))
  }

  const removeComment = (id: string) => {
    onUpdateContract((prev) => ({
      ...prev,
      comments: prev.comments.filter((c) => c.id !== id),
      updatedAt: new Date().toISOString(),
    }))
  }

  const unpinPath = (path: string) => {
    onUpdateContract((prev) => ({
      ...prev,
      pinnedPaths: prev.pinnedPaths.filter((p) => p !== path),
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleExportMarkdown = () => {
    const md = exportContractMarkdown({
      title: contractDoc.title || 'API Contract',
      data: parsedData,
      comments: contractDoc.comments,
      pinnedPaths: contractDoc.pinnedPaths,
    })
    const safeName =
      (contractDoc.title || contractDoc.id)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'contract'
    downloadFile(md, `${safeName}-checklist.md`, 'text/markdown')
    setStatusMessage('Exported Markdown checklist.')
  }

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const imported = parseImportedContract(text)
      onImportContract(imported)
      setStatusMessage(`Imported contract "${imported.title}".`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to import contract.')
    }
  }

  const filteredComments = useMemo(() => {
    if (commentFilter === 'all') return contractDoc.comments
    return contractDoc.comments.filter((c) => c.status === commentFilter)
  }, [contractDoc.comments, commentFilter])

  // Diff computation
  const diffResult = useMemo(() => {
    try {
      const p1 = JSON.parse(v1Text) as JsonValue
      const p2 = JSON.parse(v2Text) as JsonValue
      const items = diffContracts(p1, p2)
      return { valid: true as const, items, summary: summarizeContractDiff(items) }
    } catch {
      return { valid: false as const, items: [], summary: { breaking: 0, additive: 0, nonBreaking: 0, total: 0 } }
    }
  }, [v1Text, v2Text])

  // Code generation
  const generatedCode = useMemo(() => {
    if (parsedData === null) return '// Enter valid JSON in the workspace to generate contracts.'
    const rootName = isValidContractTitle(contractDoc.title)
      ? contractDoc.title
      : 'ContractPayload'
    return generateContractCode(genTarget, parsedData, rootName)
  }, [genTarget, parsedData, contractDoc.title])

  // Mock payload
  const mockJsonText = useMemo(() => {
    if (parsedData === null) return '// Enter valid JSON in the workspace to generate mocks.'
    const mock = generateMockPayload(parsedData, mockMode)
    return JSON.stringify(mock, null, 2)
  }, [parsedData, mockMode])

  const expiresLabel = formatExpiryLabel(
    (lastSaveResult?.source === 'cloud' ? lastSaveResult.expiresAt : undefined) ??
      contractDoc.expiresAt
  )

  return (
    <div className="max-w-[1600px] mx-auto w-full px-4 py-4 flex flex-col gap-4 animate-fade-in">
      {/* Studio Header & Tabs */}
      <div className="glass rounded-xl border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">API Contract Studio</h1>
          <p className="text-xs text-zinc-400">
            Review payloads, pin fields, diff breaking changes, generate schemas &amp; mock data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-white/[0.03] p-1 rounded-lg border border-white/10" role="tablist">
          {(
            [
              { id: 'review', label: 'Review & Share' },
              { id: 'diff', label: 'Breaking-Change Diff' },
              { id: 'generators', label: 'Code & OpenAPI' },
              { id: 'mock', label: 'Mock Generator' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                activeTab === tab.id
                  ? 'bg-indigo-500 text-white'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-center justify-between">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-zinc-400 hover:text-zinc-200 ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: REVIEW & SHARE */}
      {activeTab === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left column: Share & Export */}
          <div className="glass rounded-xl border border-white/10 p-4 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-zinc-100">Share &amp; Retention</h2>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="contract-title-input" className="text-xs font-medium text-zinc-400">
                Contract Name (required to share)
              </label>
              <input
                id="contract-title-input"
                type="text"
                value={contractDoc.title}
                onChange={(e) => {
                  const val = e.target.value
                  onUpdateContract((prev) => ({
                    ...prev,
                    title: val,
                    updatedAt: new Date().toISOString(),
                  }))
                  if (titleError && isValidContractTitle(val)) setTitleError(null)
                }}
                placeholder="e.g. Orders API v2"
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-black/20 border text-zinc-100 focus:outline-none focus:border-indigo-500',
                  titleError ? 'border-red-500' : 'border-white/10'
                )}
              />
              {titleError && (
                <p role="alert" className="text-xs text-red-400">
                  {titleError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">Retention</span>
              <div className="flex gap-1 bg-black/20 p-1 rounded-lg border border-white/10" role="group" aria-label="Contract retention">
                {([48, 168] as RetentionHours[]).map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    aria-pressed={ttlHours === hrs}
                    onClick={() => setTtlHours(hrs)}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                      ttlHours === hrs
                        ? 'bg-indigo-500 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {hrs === 168 ? '7 days' : '48 hours'}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="accent"
              onClick={handleSaveAndShare}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save & Create Share Link'}
            </Button>

            {shareUrl && hasValidTitle && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-400 font-medium">
                    {lastSaveResult?.source === 'local' ? 'Local link' : 'Cloud link active'}
                  </span>
                  {expiresLabel && <span className="text-zinc-400">Expires {expiresLabel}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label="Shareable contract URL"
                    className="flex-1 px-2 py-1 rounded bg-black/30 border border-white/10 text-xs mono text-zinc-200"
                  />
                  <CopyButton text={shareUrl} label="Copy" />
                </div>
              </div>
            )}

            <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-400">Export &amp; Portability</span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleExportMarkdown}>
                  Export Markdown Checklist
                </Button>
                <Button
                  size="sm"
                  onClick={() => exportContractJson(contractDoc)}
                >
                  Export .jsonlens-contract.json
                </Button>
                <Button
                  size="sm"
                  onClick={() => importInputRef.current?.click()}
                >
                  Import Contract
                </Button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,.jsonlens-contract.json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            {/* Pinned Fields */}
            <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Pinned Fields ({contractDoc.pinnedPaths.length})
              </span>
              {contractDoc.pinnedPaths.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Pin fields from Tree View or Diagram View using 📌.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {contractDoc.pinnedPaths.map((p) => (
                    <li
                      key={p}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-xs"
                    >
                      <span className="mono text-amber-300 truncate">📌 {p}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setCommentPath(p)
                            commentNoteRef.current?.focus()
                          }}
                          className="text-zinc-400 hover:text-zinc-200 px-1"
                          title="Comment on field"
                        >
                          💬
                        </button>
                        <button
                          type="button"
                          onClick={() => unpinPath(p)}
                          className="text-zinc-400 hover:text-red-400 px-1"
                          title="Unpin"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Right 2 columns: Field Comments */}
          <div className="lg:col-span-2 glass rounded-xl border border-white/10 p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-100">
                Field Comments ({contractDoc.comments.length})
              </h2>
              <div className="flex gap-1 bg-black/20 p-1 rounded-lg border border-white/10">
                {(['all', 'open', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCommentFilter(f)}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs capitalize',
                      commentFilter === f ? 'bg-white/10 text-zinc-100' : 'text-zinc-400'
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddComment} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={commentPath}
                onChange={(e) => setCommentPath(e.target.value)}
                placeholder="$.user.email"
                aria-label="Field path"
                className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-black/20 border border-white/10 text-xs mono text-zinc-200"
              />
              <input
                type="text"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                placeholder="Author"
                aria-label="Comment author"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-black/20 border border-white/10 text-xs text-zinc-200"
              />
              <input
                ref={commentNoteRef}
                type="text"
                value={commentNote}
                onChange={(e) => setCommentNote(e.target.value)}
                placeholder="Add contract review note..."
                aria-label="Comment note"
                className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-black/20 border border-white/10 text-xs text-zinc-200"
              />
              <Button type="submit" variant="accent" size="sm" className="sm:col-span-2">
                Add Note
              </Button>
            </form>

            {filteredComments.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                No comments yet. Click 💬 on any node in Tree or Diagram view, or add a note above.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredComments.map((c) => (
                  <div
                    key={c.id}
                    className={cn(
                      'p-3 rounded-lg border flex items-start justify-between gap-3',
                      c.status === 'open'
                        ? 'bg-white/[0.03] border-white/10'
                        : 'bg-emerald-500/5 border-emerald-500/20 opacity-75'
                    )}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="mono text-xs text-indigo-400">{c.path}</span>
                        <span className="text-[11px] text-zinc-400">by {c.author}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-medium uppercase',
                            c.status === 'open'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          )}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-200">{c.note}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" onClick={() => toggleCommentStatus(c.id)}>
                        {c.status === 'open' ? 'Resolve' : 'Reopen'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeComment(c.id)}
                        className="px-2 py-1 text-xs text-zinc-400 hover:text-red-400"
                        aria-label="Delete comment"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BREAKING-CHANGE DIFF */}
      {activeTab === 'diff' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass rounded-xl border border-white/10 p-3 flex flex-col gap-2">
              <span className="text-xs font-semibold text-zinc-300">v1 Payload (Baseline)</span>
              <textarea
                value={v1Text}
                onChange={(e) => setV1Text(e.target.value)}
                rows={12}
                aria-label="v1 JSON payload"
                className="w-full p-3 rounded-lg bg-black/30 border border-white/10 text-xs mono text-zinc-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="glass rounded-xl border border-white/10 p-3 flex flex-col gap-2">
              <span className="text-xs font-semibold text-zinc-300">v2 Payload (Candidate)</span>
              <textarea
                value={v2Text}
                onChange={(e) => {
                  const next = e.target.value
                  setV2Text(next)
                  onUpdateContract((prev) => ({
                    ...prev,
                    v2PayloadText: next,
                    updatedAt: new Date().toISOString(),
                  }))
                }}
                rows={12}
                aria-label="v2 JSON payload"
                className="w-full p-3 rounded-lg bg-black/30 border border-white/10 text-xs mono text-zinc-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="glass rounded-xl border border-white/10 p-4 flex flex-col gap-3">
            {!diffResult.valid ? (
              <p className="text-xs text-red-400">Both v1 and v2 must be valid JSON to compute contract diff.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-2.5 py-1 rounded-md bg-red-500/15 border border-red-500/30 text-xs font-semibold text-red-300">
                    Breaking: {diffResult.summary.breaking}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
                    Safe Additive: {diffResult.summary.additive}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300">
                    Non-breaking: {diffResult.summary.nonBreaking}
                  </span>
                </div>

                {diffResult.items.length === 0 ? (
                  <p className="text-xs text-zinc-400">No schema or value differences detected.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {diffResult.items.map((item, i) => (
                      <li
                        key={`${item.path}-${i}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0',
                              item.changeType === 'breaking' && 'bg-red-500/20 text-red-300',
                              item.changeType === 'additive' && 'bg-emerald-500/20 text-emerald-300',
                              item.changeType === 'non_breaking' && 'bg-zinc-500/20 text-zinc-300'
                            )}
                          >
                            {item.changeType.replace('_', ' ')}
                          </span>
                          <span className="mono text-indigo-300 truncate">{item.path}</span>
                        </div>
                        <span className="text-zinc-300 shrink-0">{item.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CODE & OPENAPI GENERATORS */}
      {activeTab === 'generators' && (
        <div className="glass rounded-xl border border-white/10 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 bg-black/20 p-1 rounded-lg border border-white/10">
              {GENERATOR_TABS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenTarget(g.id)}
                  className={cn(
                    'px-3 py-1.5 rounded text-xs font-medium transition-colors',
                    genTarget === g.id
                      ? 'bg-indigo-500 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <CopyButton text={generatedCode} label="Copy Code" />
              <Button
                size="sm"
                onClick={() => {
                  const ext = GENERATOR_TABS.find((g) => g.id === genTarget)?.ext ?? 'contract.txt'
                  downloadFile(generatedCode, ext)
                }}
              >
                Download
              </Button>
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-black/30 border border-white/10 text-xs mono text-zinc-200 overflow-auto max-h-[520px]">
            <code>{generatedCode}</code>
          </pre>
        </div>
      )}

      {/* TAB 4: MOCK PAYLOAD GENERATOR */}
      {activeTab === 'mock' && (
        <div className="glass rounded-xl border border-white/10 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 bg-black/20 p-1 rounded-lg border border-white/10" role="group" aria-label="Mock mode">
              <button
                type="button"
                aria-pressed={mockMode === 'realistic'}
                onClick={() => setMockMode('realistic')}
                className={cn(
                  'px-3 py-1.5 rounded text-xs font-medium transition-colors',
                  mockMode === 'realistic'
                    ? 'bg-indigo-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                Realistic
              </button>
              <button
                type="button"
                aria-pressed={mockMode === 'edge'}
                onClick={() => setMockMode('edge')}
                className={cn(
                  'px-3 py-1.5 rounded text-xs font-medium transition-colors',
                  mockMode === 'edge'
                    ? 'bg-amber-500 text-black'
                    : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                Edge-Case Stress
              </button>
            </div>

            <div className="flex items-center gap-2">
              <CopyButton text={mockJsonText} label="Copy Mock" />
              <Button
                variant="accent"
                size="sm"
                disabled={parsedData === null}
                onClick={() => {
                  onLoadIntoCanvas(mockJsonText)
                  setStatusMessage(`Loaded ${mockMode} mock payload into canvas.`)
                }}
              >
                Load into Canvas
              </Button>
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-black/30 border border-white/10 text-xs mono text-zinc-200 overflow-auto max-h-[520px]">
            <code>{mockJsonText}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
