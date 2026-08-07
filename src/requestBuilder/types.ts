export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'

export type CodeLanguage =
  | 'curl'
  | 'swift-urlsession'
  | 'swift-async'
  | 'javascript-fetch'
  | 'python-requests'
  | 'kotlin'
  | 'dart'
  | 'go'

export interface HeaderPair {
  key: string
  value: string
}

export interface ApiRequest {
  method: HttpMethod
  url: string
  headers: HeaderPair[]
  body: string
}

export const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

export const CODE_LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'swift-urlsession', label: 'Swift URLSession' },
  { id: 'swift-async', label: 'Swift async/await' },
  { id: 'javascript-fetch', label: 'JavaScript fetch' },
  { id: 'python-requests', label: 'Python requests' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'dart', label: 'Dart' },
  { id: 'go', label: 'Go' },
]

export const DEFAULT_REQUEST: ApiRequest = {
  method: 'POST',
  url: 'https://example.com/login',
  headers: [
    { key: 'Authorization', value: 'Bearer YOUR_TOKEN' },
    { key: 'Content-Type', value: 'application/json' },
  ],
  body: JSON.stringify({ email: 'test@example.com', password: 'secret' }, null, 2),
}
