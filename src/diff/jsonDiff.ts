export interface DiffEntry {
  type: 'added' | 'removed' | 'changed' | 'unchanged'
  path: string
  left?: string
  right?: string
}

export function diffJson(left: unknown, right: unknown, path = ''): DiffEntry[] {
  const entries: DiffEntry[] = []

  if (left === right) {
    if (path) entries.push({ type: 'unchanged', path, left: stringify(left), right: stringify(right) })
    return entries
  }

  const leftType = getType(left)
  const rightType = getType(right)

  if (leftType !== rightType) {
    entries.push({ type: 'changed', path: path || 'root', left: stringify(left), right: stringify(right) })
    return entries
  }

  if (leftType === 'object' && rightType === 'object') {
    const leftObj = left as Record<string, unknown>
    const rightObj = right as Record<string, unknown>
    const allKeys = new Set([...Object.keys(leftObj), ...Object.keys(rightObj)])

    for (const key of allKeys) {
      const childPath = path ? `${path}.${key}` : key
      if (!(key in leftObj)) {
        entries.push({ type: 'added', path: childPath, right: stringify(rightObj[key]) })
      } else if (!(key in rightObj)) {
        entries.push({ type: 'removed', path: childPath, left: stringify(leftObj[key]) })
      } else {
        entries.push(...diffJson(leftObj[key], rightObj[key], childPath))
      }
    }
    return entries
  }

  if (leftType === 'array' && rightType === 'array') {
    const leftArr = left as unknown[]
    const rightArr = right as unknown[]
    const maxLen = Math.max(leftArr.length, rightArr.length)

    for (let i = 0; i < maxLen; i++) {
      const childPath = `${path}[${i}]`
      if (i >= leftArr.length) {
        entries.push({ type: 'added', path: childPath, right: stringify(rightArr[i]) })
      } else if (i >= rightArr.length) {
        entries.push({ type: 'removed', path: childPath, left: stringify(leftArr[i]) })
      } else {
        entries.push(...diffJson(leftArr[i], rightArr[i], childPath))
      }
    }
    return entries
  }

  entries.push({ type: 'changed', path: path || 'root', left: stringify(left), right: stringify(right) })
  return entries
}

function getType(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  return typeof v
}

function stringify(v: unknown): string {
  if (v === undefined) return 'undefined'
  if (typeof v === 'string') return `"${v}"`
  return JSON.stringify(v)
}

export function diffToText(entries: DiffEntry[]): string {
  return entries
    .filter((e) => e.type !== 'unchanged')
    .map((e) => {
      const prefix = e.type === 'added' ? '+' : e.type === 'removed' ? '-' : '~'
      return `${prefix} ${e.path}: ${e.left ?? ''} → ${e.right ?? ''}`
    })
    .join('\n')
}

export function diffToSideBySide(left: unknown, right: unknown): { leftLines: string[]; rightLines: string[]; highlights: { index: number; type: DiffEntry['type'] }[] } {
  const leftStr = JSON.stringify(left, null, 2)
  const rightStr = JSON.stringify(right, null, 2)
  const leftLines = leftStr.split('\n')
  const rightLines = rightStr.split('\n')
  const entries = diffJson(left, right)
  const highlights: { index: number; type: DiffEntry['type'] }[] = []

  entries.forEach((e, i) => {
    if (e.type !== 'unchanged') {
      highlights.push({ index: i % Math.max(leftLines.length, 1), type: e.type })
    }
  })

  return { leftLines, rightLines, highlights }
}
