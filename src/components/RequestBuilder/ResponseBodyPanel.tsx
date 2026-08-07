import { useMemo } from 'react'
import { cn } from '../../utils/cn'
import {
  detectContentType,
  formatResponseBody,
  type ResponseContentType,
} from '../../utils/responseFormat'

interface ResponseBodyPanelProps {
  body: string
  headers: Record<string, string>
  view: 'body' | 'preview'
}

export function ResponseBodyPanel({ body, headers, view }: ResponseBodyPanelProps) {
  const contentType = useMemo(
    () => detectContentType(body, headers),
    [body, headers]
  )

  const formatted = useMemo(
    () => formatResponseBody(body, contentType),
    [body, contentType]
  )

  if (!body.trim()) {
    return <p className="p-4 text-sm text-zinc-500 italic">(empty response body)</p>
  }

  if (view === 'preview' && contentType === 'html') {
    return (
      <div className="flex flex-col h-full min-h-[200px]">
        <div className="px-3 py-1.5 border-b border-white/10 text-[10px] text-zinc-500 uppercase tracking-wider">
          HTML Preview
        </div>
        <iframe
          title="HTML response preview"
          sandbox="allow-same-origin"
          srcDoc={body}
          className="flex-1 w-full min-h-[300px] bg-white border-0"
        />
      </div>
    )
  }

  return (
    <div className="h-full">
      <ContentTypeBadge type={contentType} />
      <pre className="mono text-[12px] leading-relaxed p-4 m-0 text-zinc-300 whitespace-pre-wrap break-words">
        {formatted}
      </pre>
    </div>
  )
}

function ContentTypeBadge({ type }: { type: ResponseContentType }) {
  const labels: Record<ResponseContentType, string> = {
    json: 'JSON',
    html: 'HTML',
    xml: 'XML',
    text: 'Text',
    empty: 'Empty',
  }
  const colors: Record<ResponseContentType, string> = {
    json: 'text-green-400 bg-green-500/10 border-green-500/20',
    html: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    xml: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    text: 'text-zinc-400 bg-white/5 border-white/10',
    empty: 'text-zinc-500 bg-white/5 border-white/10',
  }

  return (
    <div className="px-4 pt-3">
      <span className={cn('inline-block px-2 py-0.5 rounded text-[10px] font-medium border', colors[type])}>
        {labels[type]}
      </span>
    </div>
  )
}
