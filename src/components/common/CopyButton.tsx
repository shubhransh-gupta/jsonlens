import { useState } from 'react'
import { copyToClipboard } from '../../utils/clipboard'
import { Button } from './Button'

interface CopyButtonProps {
  text: string
  label?: string
  className?: string
  disabled?: boolean
}

export function CopyButton({ text, label = 'Copy', className, disabled }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (disabled) return
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <Button onClick={handleCopy} className={className} variant="default" disabled={disabled}>
      {copied ? '✓ Copied' : label}
    </Button>
  )
}
