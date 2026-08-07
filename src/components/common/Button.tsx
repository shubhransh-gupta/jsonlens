import { cn } from '../../utils/cn'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'accent' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export function Button({ className, variant = 'default', size = 'sm', children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-all duration-150',
        'disabled:opacity-40 disabled:pointer-events-none',
        size === 'sm' && 'px-2.5 py-1 text-xs',
        size === 'md' && 'px-3 py-1.5 text-sm',
        size === 'lg' && 'px-4 py-2 text-sm',
        variant === 'default' && 'bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300',
        variant === 'ghost' && 'hover:bg-white/5 text-zinc-400 hover:text-zinc-200',
        variant === 'accent' && 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/50',
        variant === 'danger' && 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
