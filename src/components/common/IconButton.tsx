import { cn } from '../../utils/cn'

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

export function IconButton({ className, label, children, ...props }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center w-7 h-7 rounded-md',
        'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
