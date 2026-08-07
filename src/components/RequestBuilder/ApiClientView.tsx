import { useState, useMemo, useCallback } from 'react'
import { cn } from '../../utils/cn'
import { JsonEditor } from '../Editor/JsonEditor'
import { CopyButton } from '../common/CopyButton'
import { Button } from '../common/Button'
import { downloadFile } from '../../utils/download'
import {
  type ApiRequest,
  type CodeLanguage,
  type HttpMethod,
  HTTP_METHODS,
  CODE_LANGUAGES,
  DEFAULT_REQUEST,
} from '../../requestBuilder/types'
import { generateCode, getFileExtension } from '../../requestBuilder/generators'
import { parseCurl, requestToCurl } from '../../requestBuilder/parseCurl'
import { useApiClient, formatResponseBody } from '../../hooks/useApiClient'
import { formatBytes } from '../../parser/jsonParser'

interface ApiClientViewProps {
  onVisualize?: (body: string) => void
}

type RequestTab = 'headers' | 'body' | 'code' | 'history'
type ResponseTab = 'body' | 'headers'

const METHOD_COLORS: Record<string, string> = {
  GET: 'text-green-400 border-green-500/40 bg-green-500/10',
  POST: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  PUT: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
  PATCH: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
  DELETE: 'text-red-400 border-red-500/40 bg-red-500/10',
  HEAD: 'text-zinc-400 border-zinc-500/40 bg-zinc-500/10',
  OPTIONS: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
}

export function ApiClientView({ onVisualize }: ApiClientViewProps) {
  const [request, setRequest] = useState<ApiRequest>(DEFAULT_REQUEST)
  const [requestTab, setRequestTab] = useState<RequestTab>('headers')
  const [responseTab, setResponseTab] = useState<ResponseTab>('body')
  const [language, setLanguage] = useState<CodeLanguage>('curl')
  const [showImport, setShowImport] = useState(false)
  const [curlInput, setCurlInput] = useState('')
  const [importError, setImportError] = useState('')

  const { send, loading, response, setResponse, history, clearHistory } = useApiClient()

  const generated = useMemo(() => generateCode(request, language), [request, language])
  const formattedResponse = useMemo(
    () => (response?.body ? formatResponseBody(response.body) : ''),
    [response]
  )
  const isJsonResponse = useMemo(() => {
    if (!response?.body) return false
    try { JSON.parse(response.body); return true } catch { return false }
  }, [response])

  const updateHeader = (index: number, field: 'key' | 'value', val: string) => {
    setRequest((r) => {
      const headers = [...r.headers]
      headers[index] = { ...headers[index], [field]: val }
      return { ...r, headers }
    })
  }

  const addHeader = () => {
    setRequest((r) => ({ ...r, headers: [...r.headers, { key: '', value: '' }] }))
  }

  const removeHeader = (index: number) => {
    setRequest((r) => ({ ...r, headers: r.headers.filter((_, i) => i !== index) }))
  }

  const handleSend = useCallback(async () => {
    if (!request.url.trim()) return
    await send(request)
    setRequestTab('headers')
  }, [request, send])

  const handleImportCurl = () => {
    const result = parseCurl(curlInput)
    if ('error' in result) {
      setImportError(result.error)
      return
    }
    setRequest(result)
    setImportError('')
    setShowImport(false)
    setCurlInput('')
  }

  const loadFromHistory = (entry: typeof history[0]) => {
    setRequest(entry.request)
    setResponse(entry.response)
    setRequestTab('headers')
  }

  const showBody = !['GET', 'HEAD'].includes(request.method)
  const methodColor = METHOD_COLORS[request.method] || METHOD_COLORS.GET

  return (
    <div className="max-w-[1600px] mx-auto px-4 pb-4 animate-fade-in">
      {/* Postman-style request bar */}
      <div className="glass rounded-xl p-3 mb-3 border border-white/10">
        <div className="flex flex-wrap gap-2 items-center">
          <select
            value={request.method}
            onChange={(e) => setRequest((r) => ({ ...r, method: e.target.value as HttpMethod }))}
            className={cn(
              'px-3 py-2.5 rounded-lg border text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-indigo-500/30',
              methodColor
            )}
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <input
            type="url"
            placeholder="https://api.example.com/endpoint"
            value={request.url}
            onChange={(e) => setRequest((r) => ({ ...r, url: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 min-w-[200px] px-4 py-2.5 rounded-lg bg-white/[0.06] border border-white/15 text-sm text-zinc-100 outline-none focus:border-indigo-500/50 font-mono placeholder:text-zinc-600"
          />

          <Button
            variant="accent"
            size="md"
            onClick={handleSend}
            disabled={loading || !request.url.trim()}
            className="px-6 font-semibold"
          >
            {loading ? 'Sending…' : 'Send'}
          </Button>

          <Button onClick={() => setShowImport(!showImport)}>Import cURL</Button>
          <CopyButton text={requestToCurl(request)} label="Copy cURL" />
        </div>

        {showImport && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">
              Paste cURL command
            </label>
            <textarea
              value={curlInput}
              onChange={(e) => { setCurlInput(e.target.value); setImportError('') }}
              placeholder={'curl -X POST https://example.com/login \\\n  -H "Authorization: Bearer token" \\\n  -d \'{"email":"test@example.com"}\''}
              className="w-full h-24 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-zinc-300 font-mono outline-none focus:border-indigo-500/50 resize-none"
            />
            {importError && <p className="text-xs text-red-400 mt-1">{importError}</p>}
            <div className="flex gap-2 mt-2">
              <Button variant="accent" onClick={handleImportCurl}>Import</Button>
              <Button onClick={() => { setShowImport(false); setCurlInput('') }}>Cancel</Button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 min-h-[calc(100vh-340px)]">
        {/* Request panel */}
        <div className="flex flex-col glass rounded-xl overflow-hidden min-h-[420px]">
          <div className="flex items-center gap-1 px-3 py-2 border-b border-white/10">
            {(['headers', 'body', 'code', 'history'] as RequestTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRequestTab(tab)}
                className={cn(
                  'toolbar-tab capitalize',
                  requestTab === tab ? 'toolbar-tab-active' : 'toolbar-tab-inactive'
                )}
              >
                {tab}
                {tab === 'history' && history.length > 0 && (
                  <span className="ml-1 opacity-60">({history.length})</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-auto p-4">
            {requestTab === 'headers' && (
              <div className="space-y-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-zinc-500 uppercase tracking-wider">Request Headers</span>
                  <Button size="sm" onClick={addHeader}>+ Add Header</Button>
                </div>
                {request.headers.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Key"
                      value={h.key}
                      onChange={(e) => updateHeader(i, 'key', e.target.value)}
                      className="w-1/3 px-2.5 py-2 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-zinc-200 outline-none focus:border-indigo-500/50 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={h.value}
                      onChange={(e) => updateHeader(i, 'value', e.target.value)}
                      className="flex-1 px-2.5 py-2 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-zinc-200 outline-none focus:border-indigo-500/50 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => removeHeader(i)}
                      className="px-2 text-zinc-500 hover:text-red-400 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {requestTab === 'body' && (
              showBody ? (
                <div className="h-full min-h-[300px] rounded-lg border border-white/10 overflow-hidden">
                  <JsonEditor
                    value={request.body}
                    onChange={(body) => setRequest((r) => ({ ...r, body }))}
                    error={null}
                  />
                </div>
              ) : (
                <p className="text-sm text-zinc-500 italic">{request.method} requests typically have no body.</p>
              )
            )}

            {requestTab === 'code' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  {CODE_LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setLanguage(lang.id)}
                      className={cn(
                        'toolbar-tab text-[11px]',
                        language === lang.id ? 'toolbar-tab-active' : 'toolbar-tab-inactive'
                      )}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <pre className="mono text-[12px] leading-relaxed p-3 rounded-lg bg-black/20 border border-white/10 text-zinc-300 whitespace-pre-wrap overflow-auto max-h-[400px]">
                  {generated}
                </pre>
                <div className="flex gap-2">
                  <CopyButton text={generated} label="Copy Code" />
                  <Button onClick={() => downloadFile(generated, `request.${getFileExtension(language)}`)}>
                    Download
                  </Button>
                </div>
              </div>
            )}

            {requestTab === 'history' && (
              <div className="space-y-2">
                {history.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-8">No requests yet. Send one to build history.</p>
                ) : (
                  <>
                    <div className="flex justify-end mb-2">
                      <Button size="sm" variant="danger" onClick={clearHistory}>Clear History</Button>
                    </div>
                    {history.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => loadFromHistory(entry)}
                        className="w-full text-left px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-white/15 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className={cn('text-[10px] font-bold font-mono px-1.5 py-0.5 rounded', METHOD_COLORS[entry.request.method])}>
                            {entry.request.method}
                          </span>
                          <span className={cn(
                            'text-[10px] font-mono',
                            entry.response.ok ? 'text-green-400' : 'text-red-400'
                          )}>
                            {entry.response.status || 'ERR'}
                          </span>
                          <span className="text-xs text-zinc-400 truncate flex-1 font-mono">
                            {entry.request.url}
                          </span>
                          <span className="text-[10px] text-zinc-600 shrink-0">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Response panel */}
        <div className="flex flex-col glass rounded-xl overflow-hidden min-h-[420px]">
          <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Response</span>
            {response && (
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className={cn(
                  'font-bold px-2 py-0.5 rounded',
                  response.ok ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'
                )}>
                  {response.status} {response.statusText}
                </span>
                <span className="text-zinc-500">{response.duration.toFixed(2)}s</span>
                <span className="text-zinc-500">{formatBytes(response.size)}</span>
              </div>
            )}
          </div>

          {!response && !loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="text-4xl mb-3 opacity-20">⚡</div>
              <p className="text-zinc-400 text-sm font-medium">Send a request to see the response</p>
              <p className="text-zinc-600 text-xs mt-1 max-w-xs">
                Configure method, URL, headers & body — then hit Send. Subject to browser CORS rules.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-sm text-indigo-400 animate-pulse">Sending request…</div>
            </div>
          )}

          {response && !loading && (
            <>
              {response.error && !response.body && (
                <div className="mx-4 mt-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  {response.error}
                </div>
              )}

              <div className="flex items-center gap-1 px-3 py-2 border-b border-white/10">
                {(['body', 'headers'] as ResponseTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setResponseTab(tab)}
                    className={cn(
                      'toolbar-tab capitalize',
                      responseTab === tab ? 'toolbar-tab-active' : 'toolbar-tab-inactive'
                    )}
                  >
                    {tab}
                  </button>
                ))}
                <div className="ml-auto flex gap-1">
                  {isJsonResponse && onVisualize && (
                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => onVisualize(formattedResponse)}
                    >
                      Visualize in JSONLens
                    </Button>
                  )}
                  <CopyButton text={formattedResponse || response.body} label="Copy" />
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-auto">
                {responseTab === 'body' ? (
                  <pre className="mono text-[12px] leading-relaxed p-4 m-0 text-zinc-300 whitespace-pre-wrap">
                    {formattedResponse || response.body || '(empty)'}
                  </pre>
                ) : (
                  <div className="p-4 space-y-1">
                    {Object.entries(response.headers).map(([k, v]) => (
                      <div key={k} className="flex gap-2 text-xs font-mono">
                        <span className="text-indigo-400 shrink-0">{k}</span>
                        <span className="text-zinc-500">:</span>
                        <span className="text-zinc-300 break-all">{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Re-export for backwards compat
export { ApiClientView as RequestBuilderView }
