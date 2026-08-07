export type CorsMode = 'auto' | 'direct' | 'proxy'

export const CORS_MODE_KEY = 'jsonlens-cors-mode'

export function loadCorsMode(): CorsMode {
  try {
    const stored = localStorage.getItem(CORS_MODE_KEY)
    if (stored === 'auto' || stored === 'direct' || stored === 'proxy') return stored
  } catch { /* ignore */ }
  return 'auto'
}

export function saveCorsMode(mode: CorsMode) {
  localStorage.setItem(CORS_MODE_KEY, mode)
}

export interface ProxyProvider {
  id: string
  label: string
  /** GET-only proxies skip non-GET methods */
  getOnly?: boolean
  buildUrl: (targetUrl: string) => string
}

/** Public CORS proxies tried in order when direct fetch is blocked */
export const PROXY_PROVIDERS: ProxyProvider[] = [
  {
    id: 'corsbridge',
    label: 'CorsBridge',
    buildUrl: (url) => `https://api.cors.syrins.tech/?url=${encodeURIComponent(url)}`,
  },
  {
    id: 'corsproxy',
    label: 'corsproxy.io',
    buildUrl: (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  },
  {
    id: 'allorigins',
    label: 'AllOrigins',
    getOnly: true,
    buildUrl: (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  },
]

export function isLikelyCorsError(message: string): boolean {
  return (
    message.includes('Failed to fetch')
    || message.includes('NetworkError')
    || message.includes('Network request failed')
    || message.includes('Load failed')
  )
}

/** Detect when a proxy itself failed rather than the target API responded */
export function isProxyFailure(status: number, body: string): boolean {
  if (status === 0) return true
  if (status === 502 || status === 503 || status === 504) return true
  if (status === 403 && body.includes('not allowed')) return true
  if (body.includes('Service Temporarily Unavailable')) return true
  try {
    const parsed = JSON.parse(body) as { error?: string }
    if (parsed.error?.toLowerCase().includes('proxy')) return true
  } catch { /* not JSON */ }
  return false
}
