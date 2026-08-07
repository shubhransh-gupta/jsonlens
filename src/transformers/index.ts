import type { JsonValue } from '../types'

export function prettyPrint(value: JsonValue, indent: number | string = 2): string {
  return JSON.stringify(value, null, indent)
}

export function minify(value: JsonValue): string {
  return JSON.stringify(value)
}

export function sortKeys(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(sortKeys)
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, JsonValue> = {}
    Object.keys(value)
      .sort((a, b) => a.localeCompare(b))
      .forEach((key) => {
        sorted[key] = sortKeys((value as Record<string, JsonValue>)[key])
      })
    return sorted
  }
  return value
}

export function flatten(value: JsonValue, prefix = ''): Record<string, JsonValue> {
  const result: Record<string, JsonValue> = {}

  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      const key = prefix ? `${prefix}[${i}]` : `[${i}]`
      if (item !== null && typeof item === 'object') {
        Object.assign(result, flatten(item, key))
      } else {
        result[key] = item
      }
    })
    return result
  }

  if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const key = prefix ? `${prefix}.${k}` : k
      if (v !== null && typeof v === 'object') {
        Object.assign(result, flatten(v, key))
      } else {
        result[key] = v
      }
    }
    return result
  }

  if (prefix) result[prefix] = value
  return result
}

export function unflatten(flat: Record<string, JsonValue>): JsonValue {
  const result: Record<string, JsonValue> = {}

  for (const [flatKey, val] of Object.entries(flat)) {
    const parts = flatKey.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)
    let current: Record<string, JsonValue> = result

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]
      const nextPart = parts[i + 1]
      const isNextIndex = /^\d+$/.test(nextPart)

      if (!(part in current)) {
        current[part] = isNextIndex ? [] : {}
      }
      current = current[part] as Record<string, JsonValue>
    }

    const last = parts[parts.length - 1]
    if (/^\d+$/.test(last) && Array.isArray(current)) {
      (current as JsonValue[])[parseInt(last, 10)] = val
    } else {
      current[last] = val
    }
  }

  return result
}

export function removeNulls(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(removeNulls).filter((v) => v !== null)
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, JsonValue> = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== null) {
        result[k] = removeNulls(v)
      }
    }
    return result
  }
  return value
}

export function removeEmpty(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    const arr = value.map(removeEmpty).filter((v) => {
      if (v === null) return false
      if (v === '') return false
      if (Array.isArray(v) && v.length === 0) return false
      if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) return false
      return true
    })
    return arr
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, JsonValue> = {}
    for (const [k, v] of Object.entries(value)) {
      const cleaned = removeEmpty(v)
      if (cleaned === null) continue
      if (cleaned === '') continue
      if (Array.isArray(cleaned) && cleaned.length === 0) continue
      if (typeof cleaned === 'object' && !Array.isArray(cleaned) && Object.keys(cleaned).length === 0) continue
      result[k] = cleaned
    }
    return result
  }
  return value
}

export function escapeJson(value: JsonValue): string {
  return JSON.stringify(JSON.stringify(value))
}

export function unescapeJson(raw: string): JsonValue {
  const parsed = JSON.parse(raw)
  if (typeof parsed === 'string') {
    return JSON.parse(parsed)
  }
  return parsed
}

export type TransformType =
  | 'pretty'
  | 'minify'
  | 'sortKeys'
  | 'flatten'
  | 'unflatten'
  | 'removeNulls'
  | 'removeEmpty'
  | 'escape'
  | 'unescape'

export function applyTransform(type: TransformType, value: JsonValue, indent: number | string = 2): JsonValue | string {
  switch (type) {
    case 'pretty':
      return prettyPrint(value, indent)
    case 'minify':
      return minify(value)
    case 'sortKeys':
      return sortKeys(value)
    case 'flatten':
      return flatten(value) as unknown as JsonValue
    case 'unflatten':
      return unflatten(value as unknown as Record<string, JsonValue>)
    case 'removeNulls':
      return removeNulls(value)
    case 'removeEmpty':
      return removeEmpty(value)
    case 'escape':
      return escapeJson(value)
    case 'unescape':
      return unescapeJson(JSON.stringify(value))
    default:
      return value
  }
}
