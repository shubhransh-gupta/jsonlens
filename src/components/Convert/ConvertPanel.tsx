import type { ExportFormat } from '../../converters'
import { FORMAT_LABELS } from '../../converters'
import { CopyButton } from '../common/CopyButton'
import { Button } from '../common/Button'
import { downloadFile } from '../../utils/download'
import { cn } from '../../utils/cn'

interface ConvertPanelProps {
  output: string
  format: ExportFormat
  onFormatChange: (format: ExportFormat) => void
  disabled?: boolean
}

const FORMATS: ExportFormat[] = ['json', 'csv', 'typescript', 'swift', 'kotlin']

export function ConvertPanel({ output, format, onFormatChange, disabled }: ConvertPanelProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-white/5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Convert</h3>
        <div className="flex flex-wrap gap-1">
          {FORMATS.map((f, i) => (
            <div key={f} className="flex items-center">
              {i > 0 && <span className="text-zinc-700 mx-0.5 text-[10px]">↓</span>}
              <button
                type="button"
                disabled={disabled}
                onClick={() => onFormatChange(f)}
                className={cn(
                  'px-2 py-1 rounded text-[11px] font-medium transition-colors',
                  format === f
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    : 'bg-white/[0.03] text-zinc-500 hover:text-zinc-300 border border-transparent'
                )}
              >
                {FORMAT_LABELS[f]}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <pre className="mono text-[12px] leading-relaxed p-4 m-0 text-zinc-300 whitespace-pre-wrap">
          {disabled ? 'Paste valid JSON to convert' : output}
        </pre>
      </div>

      <div className="px-3 py-2 border-t border-white/5 flex gap-2">
        <CopyButton text={output} label="Copy" disabled={disabled} />
        <Button
          disabled={disabled}
          onClick={() => downloadFile(output, `export.${format === 'typescript' ? 'ts' : format === 'swift' ? 'swift' : format === 'kotlin' ? 'kt' : format}`)}
        >
          Download
        </Button>
      </div>
    </div>
  )
}
