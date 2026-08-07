import { useCallback, useMemo, useRef } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json } from '@codemirror/lang-json'
import { linter, lintGutter } from '@codemirror/lint'
import { EditorView } from '@codemirror/view'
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

const darkTheme = EditorView.theme({
  '&': { backgroundColor: 'transparent', height: '100%' },
  '.cm-content': { caretColor: '#818cf8', padding: '12px 0' },
  '.cm-cursor': { borderLeftColor: '#818cf8' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: '#52525b' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.03)' },
  '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.03)' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.2) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(99,102,241,0.25) !important' },
}, { dark: true })

const lightTheme = EditorView.theme({
  '&': { backgroundColor: 'transparent', height: '100%' },
  '.cm-content': { caretColor: '#4f46e5', padding: '12px 0' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: '#a1a1aa' },
  '.cm-activeLine': { backgroundColor: 'rgba(0,0,0,0.03)' },
}, { dark: false })

export function JsonEditor({ value, onChange, error, theme = 'dark' }: JsonEditorProps) {
  const editorRef = useRef<{ view?: EditorView }>({})

  const extensions = useMemo(
    () => [json(), lintGutter(), jsonLinter(), theme === 'dark' ? darkTheme : lightTheme],
    [theme]
  )

  const handleChange = useCallback(
    (val: string) => onChange(val),
    [onChange]
  )

  return (
    <div className="h-full flex flex-col">
      <CodeMirror
        value={value}
        height="100%"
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
          className="mx-3 mb-2 px-3 py-2 rounded-md text-xs text-left bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 transition-colors"
        >
          ✕ Line {error.line}, Column {error.column} — {error.message}
        </button>
      )}
    </div>
  )
}
