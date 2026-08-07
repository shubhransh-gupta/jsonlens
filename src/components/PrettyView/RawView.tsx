interface RawViewProps {
  raw: string
  wrap: boolean
}

export function RawView({ raw, wrap }: RawViewProps) {
  return (
    <pre
      className={`mono text-[13px] leading-relaxed p-4 m-0 overflow-auto h-full text-zinc-400 ${wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'}`}
    >
      {raw}
    </pre>
  )
}
