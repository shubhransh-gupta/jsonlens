import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json } from '@codemirror/lang-json'
import { linter, lintGutter } from '@codemirror/lint'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import type { ParseError } from '../../types'

interface JsonEditorProps {
  value: string
  onChange: (value: string) => void
  error: ParseError | null
  onErrorClick?: (error: ParseError) => void
  theme?: 'dark' | 'light'
}

function jsonLinter() {
  return linter((view) => {
    const text = view.state.doc.toString().trim()
    if (!text) return []
    try {
      JSON.parse(text)
      return []
    } catch (e) {
      const msg = (e as Error).message
      const posMatch = msg.match(/position\s+(\d+)/i)
      const pos = posMatch ? parseInt(posMatch[1], 10) : 0
      return [{
        from: Math.max(0, pos),
        to: Math.min(view.state.doc.length, pos + 1),
        severity: 'error' as const,
        message: msg.replace(/^JSON\.parse:\s*/i, ''),
      }]
    }
  })
}

const darkHighlight = HighlightStyle.define([
  { tag: tags.string, color: '#86efac' },
  { tag: tags.number, color: '#fbbf24' },
  { tag: tags.bool, color: '#f472b6' },
  { tag: tags.null, color: '#94a3b8' },
  { tag: tags.propertyName, color: '#818cf8' },
  { tag: tags.bracket, color: '#64748b' },
  { tag: tags.separator, color: '#64748b' },
])

const lightHighlight = HighlightStyle.define([
  { tag: tags.string, color: '#15803d' },
  { tag: tags.number, color: '#a16207' },
  { tag: tags.bool, color: '#be185d' },
  { tag: tags.null, color: '#64748b' },
  { tag: tags.propertyName, color: '#4338ca' },
  { tag: tags.bracket, color: '#52525b' },
  { tag: tags.separator, color: '#52525b' },
])

const darkTheme = EditorView.theme({
  '&': { backgroundColor: 'transparent !important', color: '#e4e4e7', height: '100%' },
  '.cm-scroller': { backgroundColor: 'transparent !important', overflow: 'auto' },
  '.cm-content': { caretColor: '#818cf8', padding: '12px 0', color: '#e4e4e7' },
  '.cm-line': { color: '#e4e4e7' },
  '.cm-cursor': { borderLeftColor: '#818cf8' },
  '.cm-gutters': { backgroundColor: 'transparent !important', border: 'none', color: '#71717a' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.04)' },
  '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.04)' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.25) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.3) !important' },
  '.cm-placeholder': { color: '#71717a' },
  '.cm-lintRange-error': { backgroundImage: 'none', borderBottom: '2px wavy #ef4444' },
}, { dark: true })

const lightTheme = EditorView.theme({
  '&': { backgroundColor: 'transparent !important', color: '#18181b', height: '100%' },
  '.cm-scroller': { backgroundColor: 'transparent !important', overflow: 'auto' },
  '.cm-content': { caretColor: '#4f46e5', padding: '12px 0', color: '#18181b' },
  '.cm-line': { color: '#18181b' },
  '.cm-cursor': { borderLeftColor: '#4f46e5' },
  '.cm-gutters': { backgroundColor: 'transparent !important', border: 'none', color: '#a1a1aa' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(0,0,0,0.04)' },
  '.cm-activeLine': { backgroundColor: 'rgba(0,0,0,0.04)' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.15) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.2) !important' },
  '.cm-placeholder': { color: '#a1a1aa' },
  '.cm-lintRange-error': { backgroundImage: 'none', borderBottom: '2px wavy #dc2626' },
}, { dark: false })

function useDocumentTheme(): 'dark' | 'light' {
  const get = () => (document.documentElement.classList.contains('light') ? 'light' : 'dark')
  const [resolved, setResolved] = useState<'dark' | 'light'>(get)
  useEffect(() => {
    const obs = new MutationObserver(() => setResolved(get()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  return resolved
}

export function JsonEditor({ value, onChange, error, theme: themeProp }: JsonEditorProps) {
  const documentTheme = useDocumentTheme()
  const theme = themeProp ?? documentTheme
  const editorRef = useRef<{ view?: EditorView }>({})

  const extensions = useMemo(
    () => [
      json(),
      lintGutter(),
      jsonLinter(),
      theme === 'dark' ? darkTheme : lightTheme,
      syntaxHighlighting(theme === 'dark' ? darkHighlight : lightHighlight),
    ],
    [theme]
  )

  const handleChange = useCallback(
    (val: string) => onChange(val),
    [onChange]
  )

  return (
    <div className="h-full flex flex-col json-editor-wrap">
      <CodeMirror
        value={value}
        height="100%"
        theme="none"
        extensions={extensions}
        onChange={handleChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: false,
          indentOnInput: true,
        }}
        placeholder={`Paste your JSON here...

{
  "hello": "world"
}`}
        className="flex-1 h-full"
        onCreateEditor={(view) => {
          editorRef.current.view = view
        }}
      />
      {error && (
        <button
          type="button"
          onClick={() => {
            const view = editorRef.current.view
            if (view && error.pos !== undefined) {
              view.dispatch({
                selection: { anchor: error.pos, head: error.pos + 1 },
                scrollIntoView: true,
              })
              view.focus()
            }
          }}
          className="mx-3 mb-2 px-3 py-2 rounded-md text-xs text-left bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 hover:bg-red-500/15 transition-colors"
        >
          ✕ Line {error.line}, Column {error.column} — {error.message}
        </button>
      )}
    </div>
  )
}
