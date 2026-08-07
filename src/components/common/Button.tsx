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
        variant === 'default' && 'btn-default',
        variant === 'ghost' && 'btn-ghost',
        variant === 'accent' && 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/60 shadow-sm shadow-indigo-500/20',
        variant === 'danger' && 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
