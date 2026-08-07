import { useState, useCallback } from 'react'
import type { ApiRequest } from '../requestBuilder/types'
import { formatBytes } from '../parser/jsonParser'

export interface ApiResponse {
  ok: boolean
  status: number
  statusText: string
  duration: number
  size: number
  headers: Record<string, string>
  body: string
  error?: string
}

export interface HistoryEntry {
  id: string
  timestamp: number
  request: ApiRequest
  response: ApiResponse
}

const HISTORY_KEY = 'jsonlens-api-history'
const MAX_HISTORY = 30

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return []
}

function saveHistory(entries: HistoryEntry[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)))
}

export function sendApiRequest(req: ApiRequest): Promise<ApiResponse> {
  const start = performance.now()
  const headerObj: Record<string, string> = {}
  req.headers.forEach((h) => {
    if (h.key.trim()) headerObj[h.key.trim()] = h.value
  })

  const hasBody = req.body.trim() && !['GET', 'HEAD'].includes(req.method)

  if (hasBody && !Object.keys(headerObj).some((k) => k.toLowerCase() === 'content-type')) {
    headerObj['Content-Type'] = 'application/json'
  }

  return fetch(req.url, {
    method: req.method,
    headers: headerObj,
    body: hasBody ? req.body.trim() : undefined,
  })
    .then(async (response) => {
      const duration = (performance.now() - start) / 1000
      const text = await response.text()
      const size = new Blob([text]).size
      const respHeaders: Record<string, string> = {}
      response.headers.forEach((v, k) => { respHeaders[k] = v })

      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        duration,
        size,
        headers: respHeaders,
        body: text,
        error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
      }
    })
    .catch((err) => {
      const duration = (performance.now() - start) / 1000
      const message = err instanceof Error ? err.message : 'Request failed'
      const isCors = message.includes('Failed to fetch') || message.includes('NetworkError')
      return {
        ok: false,
        status: 0,
        statusText: 'Error',
        duration,
        size: 0,
        headers: {},
        body: '',
        error: isCors
          ? "This API doesn't allow browser requests from this origin (CORS)."
          : message,
      }
    })
}

export function formatResponseBody(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}

export function useApiClient() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)

  const send = useCallback(async (req: ApiRequest) => {
    setLoading(true)
    setResponse(null)
    const result = await sendApiRequest(req)
    setResponse(result)
    setLoading(false)

    const entry: HistoryEntry = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      request: req,
      response: result,
    }
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, MAX_HISTORY)
      saveHistory(next)
      return next
    })

    return result
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    localStorage.removeItem(HISTORY_KEY)
  }, [])

  return { send, loading, response, setResponse, history, clearHistory, formatBytes }
}
