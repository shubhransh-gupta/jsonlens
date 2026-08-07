import { useState, useMemo } from 'react'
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

export function RequestBuilderView() {
  const [request, setRequest] = useState<ApiRequest>(DEFAULT_REQUEST)
  const [language, setLanguage] = useState<CodeLanguage>('curl')

  const generated = useMemo(() => generateCode(request, language), [request, language])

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

  const showBody = !['GET', 'HEAD'].includes(request.method)

  return (
    <div className="max-w-[1600px] mx-auto px-4 pb-4 animate-fade-in">
      {/* Header banner */}
      <div className="mb-4 glass rounded-xl p-5 border border-indigo-500/10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-indigo-400 font-medium uppercase tracking-wider mb-1">
              Request Generator
            </p>
            <h2 className="text-lg font-semibold text-zinc-100">
              API Request Builder — without an API
            </h2>
            <p className="text-sm text-zinc-500 mt-1 max-w-xl">
              Not an API client. A beautiful code-generation playground. No request is ever sent.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-green-500/10 text-green-400 border border-green-500/20 shrink-0">
            ✓ Zero network calls
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-[calc(100vh-320px)]">
        {/* Request form */}
        <div className="flex flex-col glass rounded-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-white/5">
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Request</span>
          </div>

          <div className="p-4 space-y-4 overflow-auto flex-1">
            {/* Method + URL */}
            <div className="flex gap-2">
              <select
                value={request.method}
                onChange={(e) => setRequest((r) => ({ ...r, method: e.target.value as HttpMethod }))}
                className="px-2.5 py-2 rounded-md bg-white/5 border border-white/10 text-sm font-mono font-semibold text-indigo-400 outline-none focus:border-indigo-500/50"
              >
                {HTTP_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <input
                type="url"
                placeholder="https://example.com/login"
                value={request.url}
                onChange={(e) => setRequest((r) => ({ ...r, url: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-md bg-white/5 border border-white/10 text-sm text-zinc-300 outline-none focus:border-indigo-500/50 font-mono"
              />
            </div>

            {/* Headers */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-zinc-500 uppercase tracking-wider">Headers</label>
                <Button size="sm" onClick={addHeader}>+ Add</Button>
              </div>
              <div className="space-y-2">
                {request.headers.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Header"
                      value={h.key}
                      onChange={(e) => updateHeader(i, 'key', e.target.value)}
                      className="w-1/3 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none focus:border-indigo-500/50 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={h.value}
                      onChange={(e) => updateHeader(i, 'value', e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 outline-none focus:border-indigo-500/50 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => removeHeader(i)}
                      className="px-2 text-zinc-600 hover:text-red-400 transition-colors text-xs"
                      aria-label="Remove header"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Body */}
            {showBody && (
              <div>
                <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Body</label>
                <div className="rounded-lg border border-white/10 overflow-hidden min-h-[200px] h-[280px]">
                  <JsonEditor
                    value={request.body}
                    onChange={(body) => setRequest((r) => ({ ...r, body }))}
                    error={null}
                  />
                </div>
              </div>
            )}

            {!showBody && (
              <p className="text-xs text-zinc-600 italic">
                {request.method} requests typically have no body.
              </p>
            )}
          </div>
        </div>

        {/* Generated code */}
        <div className="flex flex-col glass rounded-xl overflow-hidden min-h-[400px]">
          <div className="px-3 py-2 border-b border-white/5">
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 block">
              Generated Code
            </span>
            <div className="flex flex-wrap gap-1">
              {CODE_LANGUAGES.map((lang, i) => (
                <div key={lang.id} className="flex items-center">
                  {i > 0 && <span className="text-zinc-700 mx-0.5 text-[10px]">→</span>}
                  <button
                    type="button"
                    onClick={() => setLanguage(lang.id)}
                    className={cn(
                      'px-2 py-1 rounded text-[11px] font-medium transition-colors',
                      language === lang.id
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        : 'bg-white/[0.03] text-zinc-500 hover:text-zinc-300 border border-transparent'
                    )}
                  >
                    {lang.label}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-auto">
            <pre className="mono text-[12px] leading-relaxed p-4 m-0 text-zinc-300 whitespace-pre-wrap">
              {generated}
            </pre>
          </div>

          <div className="px-3 py-2 border-t border-white/5 flex items-center justify-between gap-2">
            <span className="text-[10px] text-zinc-600">
              Copy and paste into your project — nothing runs here.
            </span>
            <div className="flex gap-2 shrink-0">
              <CopyButton text={generated} label="Copy" />
              <Button onClick={() => downloadFile(generated, `request.${getFileExtension(language)}`)}>
                Download
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
