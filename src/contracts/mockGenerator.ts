import type { JsonArray, JsonObject, JsonValue } from '../types'

function mockStringForKey(key: string, index: number): string {
  const lower = key.toLowerCase()
  if (lower.includes('email')) return index % 2 === 0 ? 'alex.morgan@example.com' : 'sam.lee@acme.dev'
  if (lower.includes('uuid')) return '550e8400-e29b-41d4-a716-446655440000'
  if (lower === 'id' || lower.endsWith('id')) return `res_${1001 + index}`
  if (lower.includes('url') || lower.includes('avatar') || lower.includes('href')) {
    return 'https://example.com/assets/sample.png'
  }
  if (lower.includes('at') || lower.includes('date') || lower.includes('time')) {
    return '2026-12-12T10:30:00Z'
  }
  if (lower.includes('status')) return 'active'
  if (lower.includes('role')) return 'editor'
  if (lower.includes('name') || lower.includes('title')) return index % 2 === 0 ? 'Alex Morgan' : 'API Contract'
  return `sample_${key || 'value'}_${index + 1}`
}

function mockNumberForKey(key: string, original: number, index: number): number {
  const lower = key.toLowerCase()
  const isFloat = !Number.isInteger(original)
  if (lower.includes('price') || lower.includes('amount') || lower.includes('total')) {
    return Number((49.99 + index * 10).toFixed(2))
  }
  if (lower.includes('port')) return 8080
  if (isFloat) return Number((12.5 + index * 1.25).toFixed(2))
  return 100 + index
}

function buildRealistic(val: JsonValue, key = '', index = 0): JsonValue {
  if (val === null) return null
  if (typeof val === 'string') return mockStringForKey(key, index)
  if (typeof val === 'number') return mockNumberForKey(key, val, index)
  if (typeof val === 'boolean') return index % 2 === 0
  if (Array.isArray(val)) {
    if (val.length === 0) return []
    const template = val[0]
    return [buildRealistic(template, key, 0), buildRealistic(template, key, 1)]
  }
  const obj = val as JsonObject
  const out: JsonObject = {}
  for (const [k, v] of Object.entries(obj)) {
    out[k] = buildRealistic(v, k, index)
  }
  return out
}

function buildEdge(val: JsonValue, depth = 0, fieldIndex = 0): JsonValue {
  if (val === null) return null
  if (typeof val === 'string') {
    if (fieldIndex % 3 === 0) return ''
    if (fieldIndex % 3 === 1) return 'stress_' + 'x'.repeat(140) + '_<>"\'&'
    return '   whitespace-edge   '
  }
  if (typeof val === 'number') {
    if (fieldIndex % 3 === 0) return 0
    if (fieldIndex % 3 === 1) return -1
    return 9007199254740991
  }
  if (typeof val === 'boolean') return false
  if (Array.isArray(val)) {
    if (depth > 0 || fieldIndex % 2 === 0) return [] as JsonArray
    if (val.length === 0) return [] as JsonArray
    return [buildEdge(val[0], depth + 1, 0), buildEdge(val[0], depth + 1, 1)]
  }
  const obj = val as JsonObject
  const out: JsonObject = {}
  const entries = Object.entries(obj)
  entries.forEach(([k, v], idx) => {
    // Include null edge-case for some scalar fields in stress mode
    if (idx > 0 && idx % 4 === 3 && (typeof v === 'string' || typeof v === 'number')) {
      out[k] = null
    } else {
      out[k] = buildEdge(v, depth + 1, idx)
    }
  })
  return out
}

export function generateMockPayload(
  data: JsonValue,
  mode: 'realistic' | 'edge'
): JsonValue {
  return mode === 'realistic' ? buildRealistic(data) : buildEdge(data)
}
