import type { JsonValue } from '../types'

type PathSegment = string | number

function parsePath(path: string): PathSegment[] {
  if (!path || path === 'root') return []
  return path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean)
    .map((seg) => (/^\d+$/.test(seg) ? parseInt(seg, 10) : seg))
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

export function getAtPath(root: JsonValue, path: string): JsonValue | undefined {
  if (!path || path === 'root') return root
  const segments = parsePath(path)
  let current: JsonValue = root
  for (const seg of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (typeof seg === 'number' && Array.isArray(current)) {
      current = current[seg]
    } else if (typeof seg === 'string' && !Array.isArray(current)) {
      current = (current as Record<string, JsonValue>)[seg]
    } else {
      return undefined
    }
  }
  return current
}

export function deleteAtPath(root: JsonValue, path: string): JsonValue {
  if (!path || path === 'root') return root
  const segments = parsePath(path)
  if (segments.length === 0) return root

  const result = clone(root)
  let current: JsonValue = result

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]
    if (current === null || typeof current !== 'object') return result
    if (typeof seg === 'number' && Array.isArray(current)) {
      current = current[seg]
    } else if (typeof seg === 'string' && !Array.isArray(current)) {
      current = (current as Record<string, JsonValue>)[seg]
    }
  }

  const last = segments[segments.length - 1]
  if (Array.isArray(current) && typeof last === 'number') {
    current.splice(last, 1)
  } else if (current !== null && typeof current === 'object' && !Array.isArray(current) && typeof last === 'string') {
    delete (current as Record<string, JsonValue>)[last]
  }

  return result
}

export function renameKeyAtPath(root: JsonValue, path: string, newKey: string): JsonValue {
  const segments = parsePath(path)
  if (segments.length === 0) return root
  const last = segments[segments.length - 1]
  if (typeof last !== 'string') return root

  const parentPath = segments.slice(0, -1)
  const result = clone(root)
  let parent: JsonValue = result

  for (const seg of parentPath) {
    if (parent === null || typeof parent !== 'object') return root
    if (typeof seg === 'number' && Array.isArray(parent)) {
      parent = parent[seg]
    } else if (typeof seg === 'string' && !Array.isArray(parent)) {
      parent = (parent as Record<string, JsonValue>)[seg]
    }
  }

  if (parent !== null && typeof parent === 'object' && !Array.isArray(parent)) {
    const obj = parent as Record<string, JsonValue>
    if (last in obj) {
      const val = obj[last]
      delete obj[last]
      obj[newKey] = val
    }
  }

  return result
}

export interface FilterOptions {
  field: string
  operator: 'equals' | 'contains' | 'exists' | 'notNull'
  value?: string
}

function setAtPath(root: JsonValue, path: string, value: JsonValue): void {
  const segments = parsePath(path)
  if (segments.length === 0) return

  let current: JsonValue = root
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]
    if (typeof seg === 'number' && Array.isArray(current)) current = current[seg]
    else if (typeof seg === 'string' && !Array.isArray(current)) current = (current as Record<string, JsonValue>)[seg]
  }

  const last = segments[segments.length - 1]
  if (typeof last === 'number' && Array.isArray(current)) {
    current[last] = value
  } else if (typeof last === 'string' && current !== null && typeof current === 'object' && !Array.isArray(current)) {
    (current as Record<string, JsonValue>)[last] = value
  }
}

export function filterArrayAtPath(root: JsonValue, arrayPath: string, options: FilterOptions): JsonValue {
  const arr = getAtPath(root, arrayPath)
  if (!Array.isArray(arr)) return root

  const filtered = arr.filter((item) => {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) return false
    const obj = item as Record<string, JsonValue>
    const fieldVal = obj[options.field]

    switch (options.operator) {
      case 'exists':
        return options.field in obj
      case 'notNull':
        return fieldVal !== null && fieldVal !== undefined
      case 'equals':
        return String(fieldVal) === options.value
      case 'contains':
        return String(fieldVal ?? '').toLowerCase().includes((options.value ?? '').toLowerCase())
      default:
        return true
    }
  })

  const result = clone(root)
  setAtPath(result, arrayPath, filtered)
  return result
}

export function canDeleteNode(path: string): boolean {
  return !!path && path !== 'root'
}

export function canRenameNode(path: string): boolean {
  const segments = parsePath(path)
  const last = segments[segments.length - 1]
  return typeof last === 'string' && segments.length > 0
}

export function getParentArrayPath(path: string): string | null {
  const segments = parsePath(path)
  for (let i = segments.length - 1; i >= 0; i--) {
    if (typeof segments[i] === 'number') {
      return segments.slice(0, i).join('.').replace(/\.(\d+)/g, '[$1]') || null
    }
  }
  return null
}

export function setValueAtPath(root: JsonValue, path: string, value: JsonValue): JsonValue {
  if (!path || path === 'root') return value
  const result = clone(root)
  setAtPath(result, path, value)
  return result
}

export function addKeyAtPath(root: JsonValue, objectPath: string, key: string, value: JsonValue): JsonValue {
  const result = clone(root)
  const obj = getAtPath(result, objectPath)
  if (obj !== null && typeof obj === 'object' && !Array.isArray(obj)) {
    (obj as Record<string, JsonValue>)[key] = value
  }
  return result
}

export function addArrayItemAtPath(root: JsonValue, arrayPath: string, value: JsonValue): JsonValue {
  const result = clone(root)
  const arr = getAtPath(result, arrayPath)
  if (Array.isArray(arr)) {
    arr.push(value)
  }
  return result
}

export function parsePrimitiveInput(input: string): JsonValue {
  const trimmed = input.trim()
  if (trimmed === 'null') return null
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed)
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}
