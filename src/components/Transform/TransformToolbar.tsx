import type { TransformType } from '../../transformers'

interface TransformToolbarProps {
  onTransform: (type: TransformType) => void
  disabled?: boolean
}

const TRANSFORMS: { type: TransformType; label: string; desc: string }[] = [
  { type: 'pretty', label: 'Pretty Print', desc: 'Format with indentation' },
  { type: 'minify', label: 'Minify', desc: 'Single line JSON' },
  { type: 'sortKeys', label: 'Sort Keys', desc: 'Alphabetical key order' },
  { type: 'flatten', label: 'Flatten', desc: 'Dot-notation keys' },
  { type: 'unflatten', label: 'Unflatten', desc: 'Restore nested structure' },
  { type: 'removeNulls', label: 'Remove Nulls', desc: 'Strip null values' },
  { type: 'removeEmpty', label: 'Remove Empty', desc: 'Strip empty values' },
  { type: 'escape', label: 'Escape JSON', desc: 'Convert to JSON string' },
  { type: 'unescape', label: 'Unescape JSON', desc: 'Parse escaped string' },
]

export function TransformToolbar({ onTransform, disabled }: TransformToolbarProps) {
  return (
    <div className="p-4 animate-fade-in">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">Transform</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {TRANSFORMS.map(({ type, label, desc }) => (
          <button
            key={type}
            type="button"
            disabled={disabled}
            onClick={() => onTransform(type)}
            className="text-left px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-white/10 transition-all disabled:opacity-40"
          >
            <div className="text-sm text-zinc-300 font-medium">{label}</div>
            <div className="text-[11px] text-zinc-500 mt-0.5">{desc}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

export function TransformPanel({ onTransform, disabled }: TransformToolbarProps) {
  return (
    <div className="h-full overflow-auto">
      <TransformToolbar onTransform={onTransform} disabled={disabled} />
    </div>
  )
}
