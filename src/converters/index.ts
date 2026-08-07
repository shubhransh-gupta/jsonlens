import type { JsonValue } from '../types'
import { flattenForTable } from '../parser/jsonParser'

export type ExportFormat = 'json' | 'csv' | 'typescript' | 'swift' | 'kotlin'

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('')
    || 'Root'
}

function toCamelCase(str: string): string {
  const pascal = toPascalCase(str)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

function inferTsType(value: JsonValue, name = 'Root'): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return Number.isInteger(value) ? 'number' : 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    const types = new Set(value.map((v) => inferTsType(v)))
    if (types.size === 1) return `${[...types][0]}[]`
    return `(${[...types].join(' | ')})[]`
  }
  if (typeof value === 'object') {
    return toPascalCase(name)
  }
  return 'unknown'
}

function generateTsInterface(name: string, obj: Record<string, JsonValue>, generated: Map<string, string>): string {
  const className = toPascalCase(name)
  if (generated.has(className)) return className

  const lines: string[] = []
  const nested: string[] = []

  for (const [key, val] of Object.entries(obj)) {
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      const nestedName = toPascalCase(key)
      nested.push(generateTsInterface(key, val as Record<string, JsonValue>, generated))
      lines.push(`  ${key}: ${nestedName};`)
    } else if (Array.isArray(val) && val.length > 0 && val[0] !== null && typeof val[0] === 'object' && !Array.isArray(val[0])) {
      const itemName = toPascalCase(key.replace(/s$/, '') || key)
      nested.push(generateTsInterface(itemName, val[0] as Record<string, JsonValue>, generated))
      lines.push(`  ${key}: ${toPascalCase(itemName)}[];`)
    } else {
      lines.push(`  ${key}: ${inferTsType(val)};`)
    }
  }

  const body = `export interface ${className} {\n${lines.join('\n')}\n}`
  generated.set(className, body)
  return className
}

export function toTypeScript(value: JsonValue, rootName = 'Root'): string {
  if (value === null || typeof value !== 'object') {
    return `export type ${toPascalCase(rootName)} = ${inferTsType(value)};`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'export type Root = unknown[];'
    if (value[0] !== null && typeof value[0] === 'object' && !Array.isArray(value[0])) {
      const generated = new Map<string, string>()
      generateTsInterface('Item', value[0] as Record<string, JsonValue>, generated)
      const interfaces = [...generated.values()].join('\n\n')
      return `${interfaces}\n\nexport type ${toPascalCase(rootName)} = ${toPascalCase('Item')}[];`
    }
    return `export type ${toPascalCase(rootName)} = ${inferTsType(value[0])}[];`
  }

  const generated = new Map<string, string>()
  generateTsInterface(rootName, value as Record<string, JsonValue>, generated)
  return [...generated.values()].join('\n\n')
}

function inferSwiftType(value: JsonValue, name = 'Root'): string {
  if (value === null) return 'String?' // Codable optional
  if (typeof value === 'string') return 'String'
  if (typeof value === 'number') return Number.isInteger(value) ? 'Int' : 'Double'
  if (typeof value === 'boolean') return 'Bool'
  if (Array.isArray(value)) {
    if (value.length === 0) return '[AnyCodable]'
    const itemType = inferSwiftType(value[0], name)
    return `[${itemType}]`
  }
  if (typeof value === 'object') return toPascalCase(name)
  return 'String'
}

function generateSwiftStruct(name: string, obj: Record<string, JsonValue>, generated: Map<string, string>): string {
  const structName = toPascalCase(name)
  if (generated.has(structName)) return structName

  const lines: string[] = []
  const nested: string[] = []

  for (const [key, val] of Object.entries(obj)) {
    const swiftKey = toCamelCase(key)
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      nested.push(generateSwiftStruct(key, val as Record<string, JsonValue>, generated))
      lines.push(`    let ${swiftKey}: ${toPascalCase(key)}`)
    } else if (Array.isArray(val) && val.length > 0 && val[0] !== null && typeof val[0] === 'object' && !Array.isArray(val[0])) {
      const itemName = toPascalCase(key.replace(/s$/, '') || key)
      nested.push(generateSwiftStruct(itemName, val[0] as Record<string, JsonValue>, generated))
      lines.push(`    let ${swiftKey}: [${toPascalCase(itemName)}]`)
    } else if (val === null) {
      lines.push(`    let ${swiftKey}: ${inferSwiftType(val)}?`)
    } else {
      lines.push(`    let ${swiftKey}: ${inferSwiftType(val)}`)
    }
  }

  const body = `struct ${structName}: Codable {\n${lines.join('\n')}\n}`
  generated.set(structName, body)
  return structName
}

export function toSwiftCodable(value: JsonValue, rootName = 'Root'): string {
  const header = 'import Foundation\n'
  if (value === null || typeof value !== 'object') {
    return `${header}\n// Primitive value — wrap as needed\n// ${JSON.stringify(value)}`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return `${header}\ntypealias ${toPascalCase(rootName)} = [AnyCodable]`
    if (value[0] !== null && typeof value[0] === 'object' && !Array.isArray(value[0])) {
      const generated = new Map<string, string>()
      generateSwiftStruct('Item', value[0] as Record<string, JsonValue>, generated)
      return header + [...generated.values()].join('\n\n') + `\n\ntypealias ${toPascalCase(rootName)} = [${toPascalCase('Item')}]`
    }
  }

  const generated = new Map<string, string>()
  generateSwiftStruct(rootName, value as Record<string, JsonValue>, generated)
  return header + [...generated.values()].join('\n\n')
}

function inferKotlinType(value: JsonValue, name = 'Root'): string {
  if (value === null) return 'String?'
  if (typeof value === 'string') return 'String'
  if (typeof value === 'number') return Number.isInteger(value) ? 'Int' : 'Double'
  if (typeof value === 'boolean') return 'Boolean'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'List<Any>'
    return `List<${inferKotlinType(value[0], name)}>`
  }
  if (typeof value === 'object') return toPascalCase(name)
  return 'Any'
}

function generateKotlinClass(name: string, obj: Record<string, JsonValue>, generated: Map<string, string>): string {
  const className = toPascalCase(name)
  if (generated.has(className)) return className

  const props: string[] = []
  const nested: string[] = []

  for (const [key, val] of Object.entries(obj)) {
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      nested.push(generateKotlinClass(key, val as Record<string, JsonValue>, generated))
      props.push(`    val ${toCamelCase(key)}: ${toPascalCase(key)}`)
    } else if (Array.isArray(val) && val.length > 0 && val[0] !== null && typeof val[0] === 'object' && !Array.isArray(val[0])) {
      const itemName = toPascalCase(key.replace(/s$/, '') || key)
      nested.push(generateKotlinClass(itemName, val[0] as Record<string, JsonValue>, generated))
      props.push(`    val ${toCamelCase(key)}: List<${toPascalCase(itemName)}>`)
    } else {
      props.push(`    val ${toCamelCase(key)}: ${inferKotlinType(val)}`)
    }
  }

  const body = `data class ${className}(\n${props.join(',\n')}\n)`
  generated.set(className, body)
  return className
}

export function toKotlinDataClass(value: JsonValue, rootName = 'Root'): string {
  if (value === null || typeof value !== 'object') {
    return `// Primitive: ${JSON.stringify(value)}`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'typealias Root = List<Any>'
    if (value[0] !== null && typeof value[0] === 'object' && !Array.isArray(value[0])) {
      const generated = new Map<string, string>()
      generateKotlinClass('Item', value[0] as Record<string, JsonValue>, generated)
      return [...generated.values()].join('\n\n') + `\n\ntypealias ${toPascalCase(rootName)} = List<${toPascalCase('Item')}>`
    }
  }

  const generated = new Map<string, string>()
  generateKotlinClass(rootName, value as Record<string, JsonValue>, generated)
  return [...generated.values()].join('\n\n')
}

export function toCsv(value: JsonValue): string | null {
  const table = flattenForTable(value)
  if (!table) return null
  const header = table.columns.join(',')
  const rows = table.rows.map((row) =>
    table.columns.map((col) => {
      const val = row[col]
      const str = val === null || val === undefined ? '' : String(val)
      return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str
    }).join(',')
  )
  return [header, ...rows].join('\n')
}

export function convertJson(value: JsonValue, format: ExportFormat, indent: number | string = 2): string {
  switch (format) {
    case 'json':
      return JSON.stringify(value, null, indent)
    case 'csv': {
      const csv = toCsv(value)
      return csv ?? '// This JSON cannot be converted to CSV'
    }
    case 'typescript':
      return toTypeScript(value)
    case 'swift':
      return toSwiftCodable(value)
    case 'kotlin':
      return toKotlinDataClass(value)
    default:
      return JSON.stringify(value, null, indent)
  }
}

export const FORMAT_LABELS: Record<ExportFormat, string> = {
  json: 'JSON',
  csv: 'CSV',
  typescript: 'TypeScript',
  swift: 'Swift Codable',
  kotlin: 'Kotlin data class',
}

export const FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  json: 'json',
  csv: 'csv',
  typescript: 'ts',
  swift: 'swift',
  kotlin: 'kt',
}
