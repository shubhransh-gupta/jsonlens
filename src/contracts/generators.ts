import type { JsonValue } from '../types'

export type GeneratorTarget =
  | 'openapi'
  | 'typescript-zod'
  | 'pydantic'
  | 'go'
  | 'swift'

type InferredSchema =
  | { kind: 'string'; format?: 'email' | 'uuid' | 'date-time' | 'uri'; nullable?: boolean }
  | { kind: 'integer'; nullable?: boolean }
  | { kind: 'number'; nullable?: boolean }
  | { kind: 'boolean'; nullable?: boolean }
  | { kind: 'null'; nullable: true }
  | { kind: 'any'; nullable?: boolean }
  | { kind: 'array'; items: InferredSchema; nullable?: boolean }
  | {
      kind: 'object'
      name: string
      properties: Record<string, InferredSchema>
      optionalKeys: Set<string>
      nullable?: boolean
    }

function toPascalCase(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  if (!cleaned) return 'Item'
  return /^[0-9]/.test(cleaned) ? `N${cleaned}` : cleaned
}

function toCamelCase(raw: string): string {
  const pascal = toPascalCase(raw)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

function detectStringFormat(val: string): 'email' | 'uuid' | 'date-time' | 'uri' | undefined {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'email'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val)) return 'uuid'
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) return 'date-time'
  if (/^https?:\/\/\S+$/i.test(val)) return 'uri'
  return undefined
}

function mergeSchemas(a: InferredSchema, b: InferredSchema, name: string): InferredSchema {
  if (a.kind === 'null') return { ...b, nullable: true }
  if (b.kind === 'null') return { ...a, nullable: true }
  if (a.kind === b.kind) {
    if (a.kind === 'object' && b.kind === 'object') {
      const mergedProps: Record<string, InferredSchema> = { ...a.properties }
      const optionalKeys = new Set<string>([...a.optionalKeys, ...b.optionalKeys])
      for (const key of Object.keys(a.properties)) {
        if (!(key in b.properties)) optionalKeys.add(key)
      }
      for (const [key, propB] of Object.entries(b.properties)) {
        if (!(key in a.properties)) {
          optionalKeys.add(key)
          mergedProps[key] = propB
        } else {
          mergedProps[key] = mergeSchemas(a.properties[key], propB, toPascalCase(key))
        }
      }
      return {
        kind: 'object',
        name,
        properties: mergedProps,
        optionalKeys,
        nullable: Boolean(a.nullable || b.nullable),
      }
    }
    if (a.kind === 'array' && b.kind === 'array') {
      return {
        kind: 'array',
        items: mergeSchemas(a.items, b.items, `${name}Item`),
        nullable: Boolean(a.nullable || b.nullable),
      }
    }
    return { ...a, nullable: Boolean(a.nullable || b.nullable) }
  }
  if ((a.kind === 'integer' && b.kind === 'number') || (a.kind === 'number' && b.kind === 'integer')) {
    return { kind: 'number', nullable: Boolean(a.nullable || b.nullable) }
  }
  return { kind: 'any', nullable: Boolean(a.nullable || b.nullable) }
}

function inferSchema(val: JsonValue, name = 'Root'): InferredSchema {
  if (val === null) return { kind: 'null', nullable: true }
  if (typeof val === 'string') return { kind: 'string', format: detectStringFormat(val) }
  if (typeof val === 'number') return { kind: Number.isInteger(val) ? 'integer' : 'number' }
  if (typeof val === 'boolean') return { kind: 'boolean' }
  if (Array.isArray(val)) {
    if (val.length === 0) return { kind: 'array', items: { kind: 'any' } }
    let itemSchema = inferSchema(val[0], `${name}Item`)
    for (let i = 1; i < val.length; i += 1) {
      itemSchema = mergeSchemas(itemSchema, inferSchema(val[i], `${name}Item`), `${name}Item`)
    }
    return { kind: 'array', items: itemSchema }
  }
  const properties: Record<string, InferredSchema> = {}
  for (const [key, child] of Object.entries(val)) {
    properties[key] = inferSchema(child, toPascalCase(key))
  }
  return {
    kind: 'object',
    name: toPascalCase(name),
    properties,
    optionalKeys: new Set<string>(),
  }
}

function collectObjectSchemas(
  schema: InferredSchema,
  out: Extract<InferredSchema, { kind: 'object' }>[] = [],
  seen = new Set<string>()
): Extract<InferredSchema, { kind: 'object' }>[] {
  if (schema.kind === 'object') {
    for (const prop of Object.values(schema.properties)) {
      collectObjectSchemas(prop, out, seen)
    }
    if (!seen.has(schema.name)) {
      seen.add(schema.name)
      out.push(schema)
    }
  } else if (schema.kind === 'array') {
    collectObjectSchemas(schema.items, out, seen)
  }
  return out
}

function openApiSchemaLines(schema: InferredSchema, indent: number): string[] {
  const pad = ' '.repeat(indent)
  if (schema.kind === 'null') return [`${pad}type: "null"`]
  if (schema.kind === 'any') return [`${pad}nullable: true`]
  if (schema.kind === 'string') {
    const lines = [`${pad}type: ${schema.nullable ? '[string, "null"]' : 'string'}`]
    if (schema.format) lines.push(`${pad}format: ${schema.format}`)
    return lines
  }
  if (schema.kind === 'integer' || schema.kind === 'number' || schema.kind === 'boolean') {
    return [`${pad}type: ${schema.nullable ? `[${schema.kind}, "null"]` : schema.kind}`]
  }
  if (schema.kind === 'array') {
    return [
      `${pad}type: array`,
      `${pad}items:`,
      ...openApiSchemaLines(schema.items, indent + 2),
    ]
  }
  const entries = Object.entries(schema.properties)
  if (entries.length === 0) return [`${pad}type: object`]
  const lines = [`${pad}type: object`, `${pad}properties:`]
  const required: string[] = []
  for (const [key, prop] of entries) {
    lines.push(`${pad}  ${key}:`)
    lines.push(...openApiSchemaLines(prop, indent + 4))
    if (!schema.optionalKeys.has(key) && !prop.nullable) {
      required.push(key)
    }
  }
  if (required.length > 0) {
    lines.push(`${pad}required:`)
    for (const r of required) lines.push(`${pad}  - ${r}`)
  }
  return lines
}

export function generateOpenApiYaml(data: JsonValue, rootName = 'ContractPayload'): string {
  const schema = inferSchema(data, rootName)
  const schemaName = toPascalCase(rootName)
  return [
    'openapi: 3.1.0',
    'info:',
    `  title: ${schemaName} API`,
    '  version: 1.0.0',
    'paths:',
    '  /resource:',
    '    get:',
    '      summary: Get resource',
    '      responses:',
    "        '200':",
    '          description: Successful response',
    '          content:',
    '            application/json:',
    '              schema:',
    `                $ref: '#/components/schemas/${schemaName}'`,
    'components:',
    '  schemas:',
    `    ${schemaName}:`,
    ...openApiSchemaLines(schema, 6),
  ].join('\n')
}

function zodExpr(schema: InferredSchema): string {
  let base: string
  switch (schema.kind) {
    case 'string':
      base = schema.format === 'email'
        ? 'z.string().email()'
        : schema.format === 'uuid'
          ? 'z.string().uuid()'
          : schema.format === 'uri'
            ? 'z.string().url()'
            : schema.format === 'date-time'
              ? 'z.string().datetime()'
              : 'z.string()'
      break
    case 'integer':
      base = 'z.number().int()'
      break
    case 'number':
      base = 'z.number()'
      break
    case 'boolean':
      base = 'z.boolean()'
      break
    case 'null':
      return 'z.null()'
    case 'any':
      return 'z.unknown()'
    case 'array':
      base = `z.array(${zodExpr(schema.items)})`
      break
    case 'object':
      base = `${schema.name}Schema`
      break
  }
  return schema.nullable ? `${base}.nullable()` : base
}

export function generateTypeScriptZod(data: JsonValue, rootName = 'ContractPayload'): string {
  const root = inferSchema(data, rootName)
  const objects = collectObjectSchemas(root)
  const blocks: string[] = ["import { z } from 'zod'", '']

  for (const obj of objects) {
    const entries = Object.entries(obj.properties)
    blocks.push(`export const ${obj.name}Schema = z.object({`)
    for (const [key, prop] of entries) {
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key)
      const opt = obj.optionalKeys.has(key) ? '.optional()' : ''
      blocks.push(`  ${safeKey}: ${zodExpr(prop)}${opt},`)
    }
    blocks.push('})')
    blocks.push(`export type ${obj.name} = z.infer<typeof ${obj.name}Schema>`)
    blocks.push('')
  }

  if (root.kind !== 'object') {
    const rootType = toPascalCase(rootName)
    blocks.push(`export const ${rootType}Schema = ${zodExpr(root)}`)
    blocks.push(`export type ${rootType} = z.infer<typeof ${rootType}Schema>`)
  }

  return blocks.join('\n').trim()
}

function pydanticType(schema: InferredSchema, optional = false): string {
  let base: string
  switch (schema.kind) {
    case 'string':
      base = 'str'
      break
    case 'integer':
      base = 'int'
      break
    case 'number':
      base = 'float'
      break
    case 'boolean':
      base = 'bool'
      break
    case 'null':
    case 'any':
      return 'Optional[Any]'
    case 'array':
      base = `list[${pydanticType(schema.items)}]`
      break
    case 'object':
      base = schema.name
      break
  }
  return schema.nullable || optional ? `Optional[${base}]` : base
}

export function generatePydanticV2(data: JsonValue, rootName = 'ContractPayload'): string {
  const root = inferSchema(data, rootName)
  const objects = collectObjectSchemas(root)
  const lines: string[] = [
    'from typing import Any, Optional',
    'from pydantic import BaseModel',
    '',
  ]

  for (const obj of objects) {
    lines.push(`class ${obj.name}(BaseModel):`)
    const entries = Object.entries(obj.properties)
    if (entries.length === 0) {
      lines.push('    pass')
    } else {
      for (const [key, prop] of entries) {
        const opt = obj.optionalKeys.has(key)
        const pyType = pydanticType(prop, opt)
        const defaultSuffix = opt || prop.nullable ? ' = None' : ''
        lines.push(`    ${key}: ${pyType}${defaultSuffix}`)
      }
    }
    lines.push('')
  }

  return lines.join('\n').trim()
}

function goType(schema: InferredSchema, optional = false): string {
  let base: string
  switch (schema.kind) {
    case 'string':
      base = 'string'
      break
    case 'integer':
      base = 'int64'
      break
    case 'number':
      base = 'float64'
      break
    case 'boolean':
      base = 'bool'
      break
    case 'null':
    case 'any':
      return 'any'
    case 'array':
      base = `[]${goType(schema.items)}`
      break
    case 'object':
      base = schema.name
      break
  }
  if ((schema.nullable || optional) && !base.startsWith('[]') && base !== 'any') {
    return `*${base}`
  }
  return base
}

export function generateGoStruct(data: JsonValue, rootName = 'ContractPayload'): string {
  const root = inferSchema(data, rootName)
  const objects = collectObjectSchemas(root)
  const lines: string[] = ['package contract', '']

  for (const obj of objects) {
    lines.push(`type ${obj.name} struct {`)
    for (const [key, prop] of Object.entries(obj.properties)) {
      const opt = obj.optionalKeys.has(key)
      const omitempty = opt || prop.nullable ? ',omitempty' : ''
      lines.push(`\t${toPascalCase(key)} ${goType(prop, opt)} \`json:"${key}${omitempty}"\``)
    }
    lines.push('}')
    lines.push('')
  }

  return lines.join('\n').trim()
}

function swiftType(schema: InferredSchema, optional = false): string {
  let base: string
  switch (schema.kind) {
    case 'string':
      base = 'String'
      break
    case 'integer':
      base = 'Int'
      break
    case 'number':
      base = 'Double'
      break
    case 'boolean':
      base = 'Bool'
      break
    case 'null':
    case 'any':
      return 'String?'
    case 'array':
      base = `[${swiftType(schema.items)}]`
      break
    case 'object':
      base = schema.name
      break
  }
  return schema.nullable || optional ? `${base}?` : base
}

export function generateSwiftCodable(data: JsonValue, rootName = 'ContractPayload'): string {
  const root = inferSchema(data, rootName)
  const objects = collectObjectSchemas(root)
  const lines: string[] = ['import Foundation', '']

  for (const obj of objects) {
    lines.push(`struct ${obj.name}: Codable {`)
    const codingKeys: string[] = []
    for (const [key, prop] of Object.entries(obj.properties)) {
      const swiftName = toCamelCase(key)
      const opt = obj.optionalKeys.has(key)
      lines.push(`    let ${swiftName}: ${swiftType(prop, opt)}`)
      if (swiftName !== key) {
        codingKeys.push(`        case ${swiftName} = "${key}"`)
      } else {
        codingKeys.push(`        case ${swiftName}`)
      }
    }
    if (codingKeys.some((l) => l.includes('='))) {
      lines.push('')
      lines.push('    enum CodingKeys: String, CodingKey {')
      lines.push(...codingKeys)
      lines.push('    }')
    }
    lines.push('}')
    lines.push('')
  }

  return lines.join('\n').trim()
}

export function generateContractCode(
  target: GeneratorTarget,
  data: JsonValue,
  rootName = 'ContractPayload'
): string {
  switch (target) {
    case 'openapi':
      return generateOpenApiYaml(data, rootName)
    case 'typescript-zod':
      return generateTypeScriptZod(data, rootName)
    case 'pydantic':
      return generatePydanticV2(data, rootName)
    case 'go':
      return generateGoStruct(data, rootName)
    case 'swift':
      return generateSwiftCodable(data, rootName)
  }
}
