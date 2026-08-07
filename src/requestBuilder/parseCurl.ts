import type { ApiRequest, HttpMethod, HeaderPair } from './types'

export function parseCurl(curl: string): ApiRequest | { error: string } {
  const raw = curl.trim().replace(/\\\s*\n/g, ' ')
  if (!raw.toLowerCase().startsWith('curl')) {
    return { error: 'Input must start with curl' }
  }

  let method: HttpMethod = 'GET'
  let url = ''
  const headers: HeaderPair[] = []
  let body = ''

  const tokens = tokenize(raw)
  let i = 1 // skip 'curl'

  while (i < tokens.length) {
    const t = tokens[i]

    if (t === '-X' || t === '--request') {
      method = (tokens[++i]?.toUpperCase() || 'GET') as HttpMethod
      i++
      continue
    }

    if (t === '-H' || t === '--header') {
      const h = tokens[++i] || ''
      const colon = h.indexOf(':')
      if (colon > -1) {
        headers.push({
          key: h.slice(0, colon).trim(),
          value: h.slice(colon + 1).trim(),
        })
      }
      i++
      continue
    }

    if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') {
      body = tokens[++i] || ''
      if (method === 'GET') method = 'POST'
      i++
      continue
    }

    if (t === '--url') {
      url = tokens[++i] || ''
      i++
      continue
    }

    if (t.startsWith('http://') || t.startsWith('https://')) {
      url = t
      i++
      continue
    }

    i++
  }

  if (!url) return { error: 'Could not find URL in cURL command' }

  // Pretty-print JSON body if valid
  if (body.trim()) {
    try {
      body = JSON.stringify(JSON.parse(body), null, 2)
    } catch { /* keep as-is */ }
  }

  return { method, url, headers, body }
}

function tokenize(input: string): string[] {
  const tokens: string[] = []
  let cur = ''
  let quote: string | null = null

  for (let i = 0; i < input.length; i++) {
    const c = input[i]

    if (quote) {
      if (c === quote && input[i - 1] !== '\\') {
        tokens.push(cur)
        cur = ''
        quote = null
      } else {
        cur += c
      }
      continue
    }

    if (c === '"' || c === "'") {
      if (cur) {
        tokens.push(cur)
        cur = ''
      }
      quote = c
      continue
    }

    if (/\s/.test(c)) {
      if (cur) {
        tokens.push(cur)
        cur = ''
      }
      continue
    }

    cur += c
  }

  if (cur) tokens.push(cur)
  return tokens
}

export function requestToCurl(req: ApiRequest): string {
  const lines = [`curl -X ${req.method} '${req.url.replace(/'/g, "'\\''")}' \\`]
  req.headers.filter((h) => h.key.trim()).forEach((h, i, arr) => {
    const isLast = i === arr.length - 1 && !req.body.trim()
    lines.push(`  -H '${h.key}: ${h.value.replace(/'/g, "'\\''")}'${isLast ? '' : ' \\'}`)
  })
  if (req.body.trim() && !['GET', 'HEAD'].includes(req.method)) {
    lines.push(`  -d '${req.body.trim().replace(/\n\s*/g, ' ').replace(/'/g, "'\\''")}'`)
  }
  return lines.join('\n')
}
