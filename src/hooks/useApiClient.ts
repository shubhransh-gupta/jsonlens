import { useState, useCallback } from 'react'
import type { ApiRequest } from '../requestBuilder/types'
import { formatBytes } from '../parser/jsonParser'
import { classifyFetchError } from '../utils/responseFormat'
import {
  type CorsMode,
  type ProxyProvider,
  loadCorsMode,
  saveCorsMode,
  PROXY_PROVIDERS,
  isLikelyCorsError,
  isProxyFailure,
} from '../utils/corsProxy'

export interface ApiResponse {
  ok: boolean
  status: number
  statusText: string
  duration: number
  size: number
  headers: Record<string, string>
  body: string
  error?: string
  viaProxy?: boolean
  proxyName?: string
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

function buildRequestInit(req: ApiRequest): { headerObj: Record<string, string>; init: RequestInit } {
  const headerObj: Record<string, string> = {}
  req.headers.forEach((h) => {
    if (h.key.trim()) headerObj[h.key.trim()] = h.value
  })

  const hasBody = req.body.trim() && !['GET', 'HEAD'].includes(req.method)

  if (hasBody && !Object.keys(headerObj).some((k) => k.toLowerCase() === 'content-type')) {
    headerObj['Content-Type'] = 'application/json'
  }

  if (!Object.keys(headerObj).some((k) => k.toLowerCase() === 'accept')) {
    headerObj['Accept'] = '*/*'
  }

  const init: RequestInit = {
    method: req.method,
    headers: headerObj,
    body: hasBody ? req.body.trim() : undefined,
    redirect: 'follow',
    mode: 'cors',
    credentials: 'omit',
  }

  return { headerObj, init }
}

async function readResponse(response: Response, start: number, proxy?: ProxyProvider): Promise<ApiResponse> {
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
    viaProxy: !!proxy,
    proxyName: proxy?.label,
  }
}

function errorResponse(start: number, message: string): ApiResponse {
  return {
    ok: false,
    status: 0,
    statusText: 'Error',
    duration: (performance.now() - start) / 1000,
    size: 0,
    headers: {},
    body: '',
    error: classifyFetchError(message),
  }
}

async function fetchViaProvider(
  req: ApiRequest,
  init: RequestInit,
  provider: ProxyProvider | null,
  start: number
): Promise<ApiResponse> {
  const url = provider ? provider.buildUrl(req.url) : req.url
  const response = await fetch(url, init)
  const result = await readResponse(response, start, provider ?? undefined)

  if (provider && isProxyFailure(result.status, result.body)) {
    throw new Error(`Proxy ${provider.label} unavailable`)
  }

  return result
}

async function tryProxyChain(req: ApiRequest, init: RequestInit, start: number): Promise<ApiResponse | null> {
  const providers = PROXY_PROVIDERS.filter(
    (p) => !p.getOnly || req.method === 'GET' || req.method === 'HEAD'
  )

  for (const provider of providers) {
    try {
      return await fetchViaProvider(req, init, provider, start)
    } catch {
      continue
    }
  }

  return null
}

export async function sendApiRequest(req: ApiRequest, corsMode: CorsMode = 'auto'): Promise<ApiResponse> {
  const start = performance.now()
  const { init } = buildRequestInit(req)

  if (corsMode === 'proxy') {
    const proxied = await tryProxyChain(req, init, start)
    if (proxied) return proxied
    return {
      ...errorResponse(start, 'All CORS proxies failed'),
      error: 'Could not reach the API through any CORS proxy. Try again later or use Direct mode if the API allows browser requests.',
    }
  }

  try {
    const direct = await fetchViaProvider(req, init, null, start)
    return direct
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Request failed'

    if (corsMode === 'direct' || !isLikelyCorsError(message)) {
      return errorResponse(start, message)
    }

    const proxied = await tryProxyChain(req, init, start)
    if (proxied) return proxied

    return {
      ...errorResponse(start, message),
      error: `${classifyFetchError(message)} Try switching CORS mode to Proxy, or the target may block proxy access too.`,
    }
  }
}

export function useApiClient() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
  const [corsMode, setCorsModeState] = useState<CorsMode>(loadCorsMode)

  const setCorsMode = useCallback((mode: CorsMode) => {
    setCorsModeState(mode)
    saveCorsMode(mode)
  }, [])

  const send = useCallback(async (req: ApiRequest) => {
    setLoading(true)
    setResponse(null)
    const result = await sendApiRequest(req, corsMode)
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
  }, [corsMode])

  const clearHistory = useCallback(() => {
    setHistory([])
    localStorage.removeItem(HISTORY_KEY)
  }, [])

  return { send, loading, response, setResponse, history, clearHistory, corsMode, setCorsMode, formatBytes }
}
