import { useState } from 'react'
import { copyToClipboard } from '../../utils/clipboard'
import { Button } from './Button'

interface CopyButtonProps {
  text: string
  label?: string
  className?: string
}

export function CopyButton({ text, label = 'Copy', className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <Button onClick={handleCopy} className={className} variant="default">
      {copied ? '✓ Copied' : label}
    </Button>
  )
}
