export type ResponseContentType = 'json' | 'html' | 'xml' | 'text' | 'empty'

export function detectContentType(body: string, headers: Record<string, string>): ResponseContentType {
  const ct = (headers['content-type'] || headers['Content-Type'] || '').toLowerCase()

  if (!body.trim()) return 'empty'
  if (ct.includes('application/json') || ct.includes('+json')) return 'json'
  if (ct.includes('text/html') || ct.includes('application/xhtml')) return 'html'
  if (ct.includes('text/xml') || ct.includes('application/xml')) return 'xml'

  const trimmed = body.trimStart()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      JSON.parse(body)
      return 'json'
    } catch { /* fall through */ }
  }
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html') || trimmed.startsWith('<HTML')) {
    return 'html'
  }
  if (trimmed.startsWith('<?xml')) return 'xml'

  return 'text'
}

export function formatResponseBody(body: string, type: ResponseContentType): string {
  if (type === 'json') {
    try {
      return JSON.stringify(JSON.parse(body), null, 2)
    } catch {
      return body
    }
  }
  return body
}

export function isNetworkBlocked(error?: string, status?: number): boolean {
  return status === 0 && !!error?.includes('CORS')
}

export function classifyFetchError(message: string): string {
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Request blocked by the browser — usually CORS policy or network connectivity. The response body cannot be read from this origin.'
  }
  if (message.includes('aborted')) {
    return 'Request was aborted.'
  }
  return message
}
