import { useMemo } from 'react'
import type { JsonValue, IndentMode } from '../../types'

interface PrettyViewProps {
  data: JsonValue
  indent: IndentMode
  wrap: boolean
}

function highlightJson(json: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+\.?\d*(?:[eE][+-]?\d+)?)|([{}[\],:])|(\s+)/g
  let match: RegExpExecArray | null
  let i = 0

  while ((match = regex.exec(json)) !== null) {
    const [full, str, colon, bool, num, bracket] = match
    let cls = ''
    if (str !== undefined) cls = colon ? 'json-key' : 'json-string'
    else if (bool) cls = 'json-boolean'
    else if (num) cls = 'json-number'
    else if (bracket) cls = 'json-bracket'

    parts.push(
      <span key={i++} className={cls}>
        {full}
      </span>
    )
  }

  return parts.length ? parts : [json]
}

export function PrettyView({ data, indent, wrap }: PrettyViewProps) {
  const formatted = useMemo(() => {
    const ind = indent === 'tab' ? '\t' : indent
    return JSON.stringify(data, null, ind)
  }, [data, indent])

  return (
    <pre
      className={`mono text-[13px] leading-relaxed p-4 m-0 overflow-auto h-full ${wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'}`}
    >
      {highlightJson(formatted)}
    </pre>
  )
}
