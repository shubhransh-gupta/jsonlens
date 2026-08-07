import { useState, useMemo } from 'react'
import { parseJson, computeStats, formatBytes } from '../../parser/jsonParser'
import { JsonEditor } from '../Editor/JsonEditor'

export function ValidateView() {
  const [input, setInput] = useState('')
  const [schemaInput, setSchemaInput] = useState('')
  const [showSchema, setShowSchema] = useState(false)

  const result = useMemo(() => parseJson(input), [input])
  const stats = useMemo(() => computeStats(result.data, new Blob([input]).size), [result.data, input])

  const schemaErrors = useMemo(() => {
    if (!showSchema || !schemaInput.trim() || !result.valid) return []
    try {
      const schema = JSON.parse(schemaInput)
      return validateBasicSchema(result.data, schema)
    } catch (e) {
      return [{ path: '$', message: `Invalid schema: ${(e as Error).message}` }]
    }
  }, [showSchema, schemaInput, result])

  return (
    <div className="flex flex-col h-full p-4 gap-4 animate-fade-in">
      <div className="flex gap-4 flex-1 min-h-0">
        <div className="flex-1 flex flex-col glass rounded-lg overflow-hidden min-h-[200px]">
          <div className="px-3 py-2 border-b border-white/5 text-xs font-medium text-zinc-500">JSON</div>
          <div className="flex-1 min-h-0">
            <JsonEditor value={input} onChange={setInput} error={result.error} />
          </div>
        </div>
        {showSchema && (
          <div className="flex-1 flex flex-col glass rounded-lg overflow-hidden min-h-[200px]">
            <div className="px-3 py-2 border-b border-white/5 text-xs font-medium text-zinc-500">Schema</div>
            <div className="flex-1 min-h-0">
              <JsonEditor value={schemaInput} onChange={setSchemaInput} error={null} />
            </div>
          </div>
        )}
      </div>

      <div className="glass rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Validation</h3>
          <button
            type="button"
            onClick={() => setShowSchema(!showSchema)}
            className="text-xs text-indigo-400 hover:text-indigo-300"
          >
            {showSchema ? 'Hide Schema' : 'JSON Schema Validation'}
          </button>
        </div>

        {result.valid ? (
          <div className="space-y-2">
            <p className="text-sm text-green-400 font-medium">✓ Valid JSON</p>
            <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
              <span>{stats.keys} keys</span>
              <span>{stats.arrays} arrays</span>
              <span>Max depth: {stats.maxDepth}</span>
              <span>{formatBytes(stats.size)}</span>
            </div>
          </div>
        ) : result.error ? (
          <div className="space-y-1">
            <p className="text-sm text-red-400 font-medium">✕ Invalid JSON</p>
            <p className="text-xs text-zinc-400">
              Line {result.error.line} • Column {result.error.column}
            </p>
            <p className="text-xs text-zinc-500">{result.error.message}</p>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">Paste JSON to validate</p>
        )}

        {showSchema && result.valid && schemaInput.trim() && (
          <div className="mt-3 pt-3 border-t border-white/5">
            {schemaErrors.length === 0 ? (
              <p className="text-sm text-green-400">✓ Schema validation passed</p>
            ) : (
              <div>
                <p className="text-sm text-red-400 mb-2">✕ {schemaErrors.length} validation error{schemaErrors.length !== 1 ? 's' : ''}</p>
                {schemaErrors.map((err, i) => (
                  <div key={i} className="text-xs text-zinc-400 mb-1">
                    <span className="mono text-indigo-400">{err.path}</span> — {err.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface SchemaError {
  path: string
  message: string
}

function validateBasicSchema(data: unknown, schema: Record<string, unknown>, path = '$'): SchemaError[] {
  const errors: SchemaError[] = []

  if (schema.type) {
    const expected = schema.type as string
    const actual = getJsonType(data)
    if (expected !== actual) {
      errors.push({ path, message: `Expected ${expected}, got ${actual}` })
      return errors
    }
  }

  if (schema.type === 'object' && typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const props = schema.properties as Record<string, Record<string, unknown>> | undefined
    const required = schema.required as string[] | undefined

    required?.forEach((key) => {
      if (!(key in (data as Record<string, unknown>))) {
        errors.push({ path: `${path}.${key}`, message: 'Required property missing' })
      }
    })

    if (props) {
      for (const [key, propSchema] of Object.entries(props)) {
        if (key in (data as Record<string, unknown>)) {
          errors.push(...validateBasicSchema(
            (data as Record<string, unknown>)[key],
            propSchema,
            `${path}.${key}`
          ))
        }
      }
    }
  }

  if (schema.type === 'array' && Array.isArray(data)) {
    const items = schema.items as Record<string, unknown> | undefined
    if (items) {
      data.forEach((item, i) => {
        errors.push(...validateBasicSchema(item, items, `${path}[${i}]`))
      })
    }
  }

  return errors
}

function getJsonType(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (Number.isInteger(v)) return 'integer'
  return typeof v
}
