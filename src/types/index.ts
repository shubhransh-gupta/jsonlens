export type JsonValue = string | number | boolean | null | JsonObject | JsonArray
export type JsonObject = { [key: string]: JsonValue }
export type JsonArray = JsonValue[]

export type ViewMode = 'pretty' | 'tree' | 'table' | 'raw' | 'diagram'
export type AppMode = 'workspace' | 'compare' | 'validate' | 'transform' | 'manipulate' | 'postman' | 'codegen' | 'contract'
export type ThemeMode = 'dark' | 'light' | 'system'
export type IndentMode = 2 | 4 | 'tab'

export interface ParseError {
  message: string
  line: number
  column: number
  pos?: number
}

export interface ParseResult {
  valid: boolean
  data: JsonValue | null
  error: ParseError | null
  raw: string
}

export interface JsonStats {
  size: number
  keys: number
  objects: number
  arrays: number
  strings: number
  numbers: number
  booleans: number
  nulls: number
  maxDepth: number
  nodeCount: number
}

export interface TreeNode {
  id: string
  key: string
  path: string
  jsonPath: string
  type: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null'
  value: JsonValue
  children?: TreeNode[]
  depth: number
  parentId?: string
}

export interface FlatRow {
  [key: string]: string | number | boolean | null
}

export interface DiffLine {
  type: 'added' | 'removed' | 'changed' | 'unchanged'
  left?: string
  right?: string
  lineNum?: number
}

export interface Settings {
  theme: ThemeMode
  indent: IndentMode
  wrap: boolean
  optimizedMode: boolean
}

export interface SelectedNode {
  id: string
  key: string
  path: string
  jsonPath: string
  type: TreeNode['type']
  value: JsonValue
  depth: number
  childCount: number
}

export interface SearchMatch {
  nodeId: string
  path: string
  key: string
  value: string
}

export interface UrlFetchResult {
  ok: boolean
  status?: number
  statusText?: string
  duration?: number
  size?: number
  data?: JsonValue
  error?: string
}
