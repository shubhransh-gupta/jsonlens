import type { JsonValue } from '../types'
import type { ContractComment } from './types'

interface FieldRow {
  path: string
  type: string
  nullable: string
  example: string
}

function getTypeName(val: JsonValue): string {
  if (val === null) return 'null'
  if (Array.isArray(val)) return 'array'
  if (typeof val === 'number') return Number.isInteger(val) ? 'integer' : 'number'
  return typeof val
}

function collectFieldRows(val: JsonValue, path: string, rows: FieldRow[]): void {
  if (val === null || typeof val !== 'object') {
    const rawExample = JSON.stringify(val)
    const example = rawExample.length > 48 ? `${rawExample.slice(0, 45)}...` : rawExample
    rows.push({
      path,
      type: getTypeName(val),
      nullable: val === null ? 'Yes' : 'No',
      example: example.replace(/\|/g, '\\|'),
    })
    return
  }

  if (Array.isArray(val)) {
    rows.push({
      path,
      type: `array (${val.length})`,
      nullable: 'No',
      example: val.length === 0 ? '[]' : '[...]',
    })
    if (val.length > 0) {
      collectFieldRows(val[0], `${path}[]`, rows)
    }
    return
  }

  const entries = Object.entries(val)
  if (path !== '$') {
    rows.push({
      path,
      type: `object (${entries.length} keys)`,
      nullable: 'No',
      example: '{...}',
    })
  }
  for (const [key, child] of entries) {
    collectFieldRows(child, `${path}.${key}`, rows)
  }
}

export function exportContractMarkdown(params: {
  title: string
  data: JsonValue | null
  comments: ContractComment[]
  pinnedPaths: string[]
}): string {
  const { title, data, comments, pinnedPaths } = params
  const pinnedSet = new Set(pinnedPaths)
  const lines: string[] = []

  lines.push(`# ${title || 'API Contract'} — Checklist`)
  lines.push('')

  if (data !== null) {
    const rows: FieldRow[] = []
    collectFieldRows(data, '$', rows)

    lines.push('## Schema Fields')
    lines.push('')
    lines.push('| Path | Type | Nullable | Example | Pinned | Open Notes |')
    lines.push('| --- | --- | --- | --- | --- | --- |')

    for (const row of rows) {
      const isPinned = pinnedSet.has(row.path) ? '📌 Yes' : '—'
      const openNotes = comments
        .filter((c) => c.path === row.path && c.status === 'open')
        .map((c) => `${c.author}: ${c.note.replace(/\|/g, '\\|')}`)
        .join('; ')
      lines.push(
        `| \`${row.path}\` | ${row.type} | ${row.nullable} | \`${row.example}\` | ${isPinned} | ${openNotes || '—'} |`
      )
    }
    lines.push('')
  }

  if (pinnedPaths.length > 0) {
    lines.push('## Pinned Fields')
    lines.push('')
    for (const p of pinnedPaths) {
      lines.push(`- 📌 \`${p}\``)
    }
    lines.push('')
  }

  if (comments.length > 0) {
    lines.push('## Comment Threads')
    lines.push('')
    for (const c of comments) {
      const badge = c.status === 'open' ? 'OPEN' : 'RESOLVED'
      lines.push(`- **[${badge}]** \`${c.path}\` — **${c.author}**: ${c.note}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}
