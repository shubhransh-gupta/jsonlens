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
        variant === 'default' && [
          'border',
          'bg-black/5 border-black/10 text-zinc-700',
          'dark:bg-white/5 dark:border-white/10 dark:text-zinc-300',
          'hover:bg-black/10 dark:hover:bg-white/10',
        ],
        variant === 'ghost' && [
          'text-zinc-600 hover:text-zinc-900 hover:bg-black/5',
          'dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-white/5',
        ],
        variant === 'accent' && 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/50',
        variant === 'danger' && [
          'bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20',
          'dark:text-red-400',
        ],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
