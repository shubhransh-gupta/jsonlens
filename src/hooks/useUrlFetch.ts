import { useState, useCallback } from 'react'
import type { UrlFetchResult, JsonValue } from '../types'

export function useUrlFetch() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<UrlFetchResult | null>(null)

  const fetchJson = useCallback(async (url: string) => {
    setLoading(true)
    setResult(null)
    const start = performance.now()

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      })
      const duration = (performance.now() - start) / 1000
      const text = await response.text()
      const size = new Blob([text]).size

      if (!response.ok) {
        setResult({
          ok: false,
          status: response.status,
          statusText: response.statusText,
          duration,
          size,
          error: `HTTP ${response.status}: ${response.statusText}`,
        })
        return null
      }

      let data: JsonValue
      try {
        data = JSON.parse(text)
      } catch {
        setResult({
          ok: false,
          duration,
          size,
          error: 'Response is not valid JSON',
        })
        return null
      }

      const fetchResult: UrlFetchResult = {
        ok: true,
        status: response.status,
        statusText: response.statusText,
        duration,
        size,
        data,
      }
      setResult(fetchResult)
      return data
    } catch (err) {
      const duration = (performance.now() - start) / 1000
      const message = err instanceof Error ? err.message : 'Fetch failed'
      const isCors = message.includes('Failed to fetch') || message.includes('NetworkError')
      setResult({
        ok: false,
        duration,
        error: isCors
          ? "This API doesn't allow browser requests from this origin."
          : message,
      })
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { fetchJson, loading, result, clearResult: () => setResult(null) }
}
