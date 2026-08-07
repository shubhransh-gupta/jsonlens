import type { ApiRequest, CodeLanguage } from './types'

function escapeShellSingle(s: string): string {
  return s.replace(/'/g, `'\\''`)
}

function escapeSwiftString(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function escapeKotlinString(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function escapeGoRaw(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/`/g, '\\`')
}

function hasBody(method: string, body: string): boolean {
  return body.trim().length > 0 && !['GET', 'HEAD'].includes(method)
}

function effectiveHeaders(req: ApiRequest): { key: string; value: string }[] {
  const headers = req.headers.filter((h) => h.key.trim())
  const hasContentType = headers.some((h) => h.key.toLowerCase() === 'content-type')
  if (hasBody(req.method, req.body) && !hasContentType) {
    return [...headers, { key: 'Content-Type', value: 'application/json' }]
  }
  return headers
}

function tryParseJsonBody(body: string): object | null {
  try {
    return JSON.parse(body.trim())
  } catch {
    return null
  }
}

export function generateCode(req: ApiRequest, lang: CodeLanguage): string {
  switch (lang) {
    case 'curl': return generateCurl(req)
    case 'swift-urlsession': return generateSwiftURLSession(req)
    case 'swift-async': return generateSwiftAsync(req)
    case 'javascript-fetch': return generateJavaScriptFetch(req)
    case 'python-requests': return generatePythonRequests(req)
    case 'kotlin': return generateKotlin(req)
    case 'dart': return generateDart(req)
    case 'go': return generateGo(req)
    default: return ''
  }
}

function generateCurl(req: ApiRequest): string {
  const lines: string[] = [`curl -X ${req.method} '${escapeShellSingle(req.url)}' \\`]
  const headers = effectiveHeaders(req)

  headers.forEach((h, i) => {
    const isLast = i === headers.length - 1 && !hasBody(req.method, req.body)
    lines.push(`  -H '${escapeShellSingle(h.key)}: ${escapeShellSingle(h.value)}'${isLast ? '' : ' \\'}`)
  })

  if (hasBody(req.method, req.body)) {
    const body = req.body.trim().replace(/\n\s*/g, ' ')
    lines.push(`  -d '${escapeShellSingle(body)}'`)
  }

  return lines.join('\n')
}

function generateSwiftURLSession(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerLines = headers
    .map((h) => `request.setValue("${escapeSwiftString(h.value)}", forHTTPHeaderField: "${escapeSwiftString(h.key)}")`)
    .join('\n')

  let bodyBlock = ''
  if (hasBody(req.method, req.body)) {
    bodyBlock = `\nrequest.httpBody = """\n${req.body.trim()}\n""".data(using: .utf8)`
  }

  return `import Foundation

let url = URL(string: "${escapeSwiftString(req.url)}")!
var request = URLRequest(url: url)
request.httpMethod = "${req.method}"
${headerLines}${bodyBlock}

let task = URLSession.shared.dataTask(with: request) { data, response, error in
    if let error = error {
        print("Error:", error)
        return
    }
    guard let data = data else { return }
    print(String(data: data, encoding: .utf8) ?? "")
}
task.resume()`
}

function generateSwiftAsync(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerLines = headers
    .map((h) => `request.setValue("${escapeSwiftString(h.value)}", forHTTPHeaderField: "${escapeSwiftString(h.key)}")`)
    .join('\n')

  let bodyBlock = ''
  if (hasBody(req.method, req.body)) {
    bodyBlock = `\nrequest.httpBody = """\n${req.body.trim()}\n""".data(using: .utf8)`
  }

  return `import Foundation

let url = URL(string: "${escapeSwiftString(req.url)}")!
var request = URLRequest(url: url)
request.httpMethod = "${req.method}"
${headerLines}${bodyBlock}

Task {
    do {
        let (data, response) = try await URLSession.shared.data(for: request)
        if let http = response as? HTTPURLResponse {
            print("Status:", http.statusCode)
        }
        print(String(data: data, encoding: .utf8) ?? "")
    } catch {
        print("Error:", error)
    }
}`
}

function generateJavaScriptFetch(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerObj = headers.map((h) => `    '${h.key.replace(/'/g, "\\'")}': '${h.value.replace(/'/g, "\\'")}',`).join('\n')

  const parsed = tryParseJsonBody(req.body)
  let bodyLine = ''
  if (hasBody(req.method, req.body)) {
    if (parsed) {
      bodyLine = `  body: JSON.stringify(${JSON.stringify(parsed, null, 2).split('\n').join('\n  ')}),\n`
    } else {
      bodyLine = `  body: ${JSON.stringify(req.body.trim())},\n`
    }
  }

  const methodNeedsBody = hasBody(req.method, req.body)

  return `const response = await fetch('${req.url.replace(/'/g, "\\'")}', {
  method: '${req.method}',
  headers: {
${headerObj}
  },
${bodyLine}});

if (!response.ok) {
  throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
}

const data = await response.json();
console.log(data);`.replace(`,\n}`, methodNeedsBody ? '\n}' : '\n}')
}

function generatePythonRequests(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerLines = Object.entries(
    headers.reduce<Record<string, string>>((acc, h) => { acc[h.key] = h.value; return acc }, {})
  )
  const headerStr = headerLines.length
    ? `headers={\n${headerLines.map(([k, v]) => `        '${k.replace(/'/g, "\\'")}': '${v.replace(/'/g, "\\'")}',`).join('\n')}\n    },\n    `
    : ''

  const parsed = tryParseJsonBody(req.body)
  const method = req.method.toLowerCase()

  if (hasBody(req.method, req.body)) {
    if (parsed) {
      const jsonStr = JSON.stringify(parsed, null, 4)
        .split('\n')
        .map((l, i) => (i === 0 ? l : '    ' + l))
        .join('\n')
      return `import requests

response = requests.${method}(\n    '${req.url.replace(/'/g, "\\'")}',\n    ${headerStr}json=${jsonStr}\n)

response.raise_for_status()
print(response.json())`
    }
    return `import requests

response = requests.${method}(\n    '${req.url.replace(/'/g, "\\'")}',\n    ${headerStr}data='''${req.body.trim()}'''\n)

response.raise_for_status()
print(response.text)`
  }

  return `import requests

response = requests.${method}(\n    '${req.url.replace(/'/g, "\\'")}',\n    ${headerStr.trim() || ''}\n)

response.raise_for_status()
print(response.json())`
}

function generateKotlin(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerLines = headers
    .map((h) => `    .addHeader("${escapeKotlinString(h.key)}", "${escapeKotlinString(h.value)}")`)
    .join('\n')

  const methodFn = req.method === 'GET' ? 'get' : req.method === 'POST' ? 'post' : req.method === 'PUT' ? 'put' : req.method === 'PATCH' ? 'patch' : req.method === 'DELETE' ? 'delete' : 'method("${req.method}", null)'

  if (hasBody(req.method, req.body)) {
    return `import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

val client = OkHttpClient()

val body = """${req.body.trim()}""".toRequestBody("application/json".toMediaType())

val request = Request.Builder()
    .url("${escapeKotlinString(req.url)}")
    .${methodFn}(body)
${headerLines}
    .build()

client.newCall(request).execute().use { response ->
    println(response.body?.string())
}`
  }

  const builderMethod = req.method === 'GET' ? 'get()' : `.method("${req.method}", null)`

  return `import okhttp3.OkHttpClient
import okhttp3.Request

val client = OkHttpClient()

val request = Request.Builder()
    .url("${escapeKotlinString(req.url)}")
    ${req.method === 'GET' ? '.get()' : builderMethod}
${headerLines}
    .build()

client.newCall(request).execute().use { response ->
    println(response.body?.string())
}`
}

function generateDart(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerMap = headers
    .map((h) => `    '${h.key.replace(/'/g, "\\'")}': '${h.value.replace(/'/g, "\\'")}',`)
    .join('\n')

  const method = req.method.toLowerCase()

  if (hasBody(req.method, req.body)) {
    return `import 'package:http/http.dart' as http;

Future<void> main() async {
  final response = await http.${method}(
    Uri.parse('${req.url.replace(/'/g, "\\'")}'),
    headers: {
${headerMap}
    },
    body: '''${req.body.trim()}''',
  );

  print('Status: \${response.statusCode}');
  print(response.body);
}`
  }

  return `import 'package:http/http.dart' as http;

Future<void> main() async {
  final response = await http.${method}(
    Uri.parse('${req.url.replace(/'/g, "\\'")}'),
    headers: {
${headerMap}
    },
  );

  print('Status: \${response.statusCode}');
  print(response.body);
}`
}

function generateGo(req: ApiRequest): string {
  const headers = effectiveHeaders(req)
  const headerLines = headers
    .map((h) => `\treq.Header.Set("${h.key.replace(/"/g, '\\"')}", "${h.value.replace(/"/g, '\\"')}")`)
    .join('\n')

  if (hasBody(req.method, req.body)) {
    return `package main

import (
\t"bytes"
\t"fmt"
\t"io"
\t"net/http"
)

func main() {
\tbody := []byte(\`${escapeGoRaw(req.body.trim())}\`)
\treq, err := http.NewRequest("${req.method}", "${req.url.replace(/"/g, '\\"')}", bytes.NewBuffer(body))
\tif err != nil {
\t\tpanic(err)
\t}
${headerLines}

\tclient := &http.Client{}
\tresp, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer resp.Body.Close()

\tdata, _ := io.ReadAll(resp.Body)
\tfmt.Println(string(data))
}`
  }

  return `package main

import (
\t"fmt"
\t"io"
\t"net/http"
)

func main() {
\treq, err := http.NewRequest("${req.method}", "${req.url.replace(/"/g, '\\"')}", nil)
\tif err != nil {
\t\tpanic(err)
\t}
${headerLines}

\tclient := &http.Client{}
\tresp, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer resp.Body.Close()

\tdata, _ := io.ReadAll(resp.Body)
\tfmt.Println(string(data))
}`
}

export function getFileExtension(lang: CodeLanguage): string {
  switch (lang) {
    case 'curl': return 'sh'
    case 'swift-urlsession':
    case 'swift-async': return 'swift'
    case 'javascript-fetch': return 'js'
    case 'python-requests': return 'py'
    case 'kotlin': return 'kt'
    case 'dart': return 'dart'
    case 'go': return 'go'
    default: return 'txt'
  }
}
