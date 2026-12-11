import type { JsonValue } from '../types'
import type { ContractDiffItem } from './types'

function getJsonType(val: JsonValue): string {
  if (val === null) return 'null'
  if (Array.isArray(val)) return 'array'
  if (typeof val === 'number') return Number.isInteger(val) ? 'integer' : 'number'
  return typeof val
}

function isPlainObject(val: JsonValue): val is Record<string, JsonValue> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function compareValues(
  v1: JsonValue,
  v2: JsonValue,
  path: string,
  items: ContractDiffItem[]
): void {
  const t1 = getJsonType(v1)
  const t2 = getJsonType(v2)

  if (t1 !== t2) {
    // Widening: null -> concrete type, or integer -> number
    if (t1 === 'null' && t2 !== 'null') {
      items.push({
        path,
        changeType: 'additive',
        detail: `Field became non-null (${t2})`,
        v1Type: t1,
        v2Type: t2,
      })
      return
    }
    if (t1 === 'integer' && t2 === 'number') {
      items.push({
        path,
        changeType: 'additive',
        detail: 'Numeric type widened from integer to number',
        v1Type: t1,
        v2Type: t2,
      })
      return
    }
    if (t1 === 'number' && t2 === 'integer') {
      items.push({
        path,
        changeType: 'non_breaking',
        detail: 'Numeric value narrowed from float to integer',
        v1Type: t1,
        v2Type: t2,
      })
      return
    }
    if (t1 !== 'null' && t2 === 'null') {
      items.push({
        path,
        changeType: 'breaking',
        detail: `Field became nullable (was ${t1})`,
        v1Type: t1,
        v2Type: t2,
      })
      return
    }

    items.push({
      path,
      changeType: 'breaking',
      detail: `Incompatible type change: ${t1} -> ${t2}`,
      v1Type: t1,
      v2Type: t2,
    })
    return
  }

  if (isPlainObject(v1) && isPlainObject(v2)) {
    const keys1 = Object.keys(v1)
    const keys2 = Object.keys(v2)
    const set1 = new Set(keys1)
    const set2 = new Set(keys2)

    for (const key of keys1) {
      const childPath = `${path}.${key}`
      if (!set2.has(key)) {
        items.push({
          path: childPath,
          changeType: 'breaking',
          detail: `Removed field "${key}"`,
          v1Type: getJsonType(v1[key]),
        })
      } else {
        compareValues(v1[key], v2[key], childPath, items)
      }
    }

    for (const key of keys2) {
      if (!set1.has(key)) {
        items.push({
          path: `${path}.${key}`,
          changeType: 'additive',
          detail: `Added field "${key}"`,
          v2Type: getJsonType(v2[key]),
        })
      }
    }
    return
  }

  if (Array.isArray(v1) && Array.isArray(v2)) {
    if (v1.length > 0 && v2.length > 0) {
      compareValues(v1[0], v2[0], `${path}[]`, items)
    } else if (v1.length === 0 && v2.length > 0) {
      items.push({
        path: `${path}[]`,
        changeType: 'additive',
        detail: `Array now contains ${getJsonType(v2[0])} items`,
        v2Type: getJsonType(v2[0]),
      })
    } else if (v1.length > 0 && v2.length === 0) {
      items.push({
        path: `${path}[]`,
        changeType: 'non_breaking',
        detail: 'Array is empty in v2',
        v1Type: getJsonType(v1[0]),
      })
    }
    return
  }

  if (v1 !== v2) {
    items.push({
      path,
      changeType: 'non_breaking',
      detail: `Example value changed (${JSON.stringify(v1)} -> ${JSON.stringify(v2)})`,
      v1Type: t1,
      v2Type: t2,
    })
  }
}

export function diffContracts(
  v1: JsonValue,
  v2: JsonValue,
  basePath = '$'
): ContractDiffItem[] {
  const items: ContractDiffItem[] = []
  compareValues(v1, v2, basePath, items)
  return items
}

export function summarizeContractDiff(items: ContractDiffItem[]): {
  breaking: number
  additive: number
  nonBreaking: number
  total: number
} {
  let breaking = 0
  let additive = 0
  let nonBreaking = 0
  for (const item of items) {
    if (item.changeType === 'breaking') breaking += 1
    else if (item.changeType === 'additive') additive += 1
    else nonBreaking += 1
  }
  return { breaking, additive, nonBreaking, total: items.length }
}
