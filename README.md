# JSONLens

> **See your JSON differently.**

JSONLens is a fast, privacy-first JSON visualization and transformation playground for developers. Paste JSON, explore it visually, manipulate it, send API requests, and generate client code — no account, no backend, no tracking.

**Live demo:** [https://shubhransh-gupta.github.io/jsonlens/](https://shubhransh-gupta.github.io/jsonlens/)

## Modes

| Tab | What it does |
|-----|--------------|
| **Format** | Two-pane editor with Pretty, Tree, Table, and Raw views |
| **Manipulate** | Visual JSON editing — delete, rename, filter, flatten — plus format conversion |
| **Postman** | Send HTTP requests from the browser with response inspection |
| **Code Gen** | Build an API request and export code (no network calls) |
| **Compare** | Side-by-side JSON diff with added/removed/changed highlighting |
| **Transform** | Minify, sort keys, flatten/unflatten, remove nulls, escape/unescape |
| **Validate** | Real-time JSON validation with optional JSON Schema support |

## Features

### Format workspace

- **Pretty Print** — Beautifully formatted JSON with syntax highlighting
- **Tree View** — Interactive expandable tree with copy path/value/JSON actions
- **Table View** — Auto-convert arrays to sortable, searchable tables with CSV export
- **Raw View** — See your input exactly as pasted
- **Search** — Find keys and values across the tree
- **Statistics** — Keys, arrays, depth, size, and type counts
- **Depth Map** — Visual nesting representation
- **URL Import** — Fetch JSON from APIs (CORS permitting)
- **Large JSON** — Virtualized rendering for big payloads

### Manipulate

- **Visual editing** — Delete nodes, rename keys, and filter arrays in the tree
- **Convert** — Export JSON to CSV, TypeScript interfaces, Swift structs, or Kotlin data classes

### Postman (API client)

- **Send requests** — GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS with custom headers and body
- **cURL import/export** — Paste a cURL command or copy the current request as cURL
- **Response inspection** — Status, timing, size, headers, and formatted body
- **HTML preview** — When an API returns HTML, view a rendered preview or raw source
- **JSON / XML / text** — Auto-detects content type and formats accordingly
- **Visualize in JSONLens** — Send a JSON response straight into the Format workspace
- **Request history** — Re-run recent requests from the history tab

### Code Gen

- **Multi-language export** — cURL, JavaScript fetch, Python requests, Go, Kotlin, Dart, Swift (URLSession & async/await)
- **Client-side only** — Generates code without making network requests
- **cURL import** — Start from an existing cURL command

### General

- **Command Palette** — `⌘K` / `Ctrl+K` for quick actions
- **Themes** — Dark (default), light, and system
- **100% Client-Side** — Your data never leaves your browser

## Quick Start

```bash
git clone https://github.com/shubhransh-gupta/jsonlens.git
cd jsonlens
npm install
npm run dev
```

Open [http://localhost:5173/jsonlens/](http://localhost:5173/jsonlens/)

## Build

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

The repo includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that automatically builds and deploys on push to `main`.

1. Fork or clone this repo
2. Enable GitHub Pages: Settings → Pages → Source: **GitHub Actions**
3. Push to `main`

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘/Ctrl + K` | Command palette |
| `⌘/Ctrl + Enter` | Format JSON |
| `⌘/Ctrl + Shift + F` | Minify JSON |
| `⌘/Ctrl + Shift + C` | Copy formatted JSON |
| `⌘/Ctrl + B` | Switch to tree view |
| `Esc` | Close panel |

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- CodeMirror 6
- TanStack Virtual

## Privacy

🔒 **Your data stays in your browser.**

No accounts. No uploads. No tracking. API requests from the Postman tab and URL fetching in Format mode are subject to browser CORS rules — requests are sent directly from your browser, not proxied through a server.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).

Built with ❤️ by [Shubhransh Gupta](https://github.com/shubhransh-gupta) as open source.
