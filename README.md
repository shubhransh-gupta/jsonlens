# JSONLens — Free Online JSON Formatter, Validator & Viewer

> **The all-in-one JSON playground for developers.** Format, validate, visualize, and edit JSON online — free, private, no signup.

JSONLens is a fast, privacy-first **online JSON formatter**, **JSON beautifier**, **JSON validator**, **JSON viewer**, and **API Contract Studio**. Paste JSON and instantly pretty print it, check syntax, explore a tree or diagram graph, compare diffs, review & share API contracts (48h / 7-day links), generate OpenAPI/Zod/Pydantic/Go/Swift models, send API requests, and generate client code — no signup required.

**Live demo:** [https://jsonlenses.vercel.app/](https://jsonlenses.vercel.app/)

## Screenshots

### Format — JSON formatter, pretty print & tree viewer
Paste JSON on the left, switch between Pretty, Tree, Diagram, Table, and Raw views on the right.

![JSONLens format workspace — JSON formatter and pretty print viewer](./docs/images/format-workspace.png)

### Manipulate — visual editor & format conversion
Edit JSON in a tree, then convert to CSV, TypeScript, Swift, or Kotlin.

![JSONLens manipulate mode — visual JSON editor and convert panel](./docs/images/manipulate-convert.png)

### Postman — API client built in
Send HTTP requests, import cURL, preview responses, and visualize JSON — with CORS auto-fallback.

![JSONLens Postman client — send API requests and inspect responses](./docs/images/postman-client.png)

## Modes

| Tab | What it does |
|-----|--------------|
| **Format** | Two-pane editor with Pretty, Tree, Diagram, Table, and Raw views (plus inline 📌 pin & 💬 comment actions) |
| **Contracts** | **API Contract Studio**: review comments, 48h / 7d share links, v1 vs v2 breaking-change diff, OpenAPI/code gen, mock payloads |
| **Manipulate** | Visual JSON editing — delete, rename, filter, flatten — plus format conversion |
| **Postman** | Send HTTP requests from the browser with response inspection |
| **Code Gen** | Build an API request and export code (no network calls) |
| **Compare** | Side-by-side JSON diff with added/removed/changed highlighting |
| **Validate** | Real-time JSON validation with optional JSON Schema support |

## Features

### Format workspace

- **Pretty Print** — Beautifully formatted JSON with syntax highlighting
- **Tree View** — Interactive expandable tree with copy path/value/JSON actions
- **Diagram View** — JSON Crack–style interactive ER graph with pan, zoom, and live editing
- **Table View** — Auto-convert arrays to sortable, searchable tables with CSV export
- **Raw View** — See your input exactly as pasted
- **Search** — Find keys and values across the tree
- **Statistics** — Keys, arrays, depth, size, and type counts
- **Depth Map** — Visual nesting representation
- **URL Import** — Fetch JSON from APIs (CORS permitting)
- **Large JSON** — Virtualized rendering for big payloads

### Diagram (interactive graph)

Inspired by [JSON Crack](https://jsoncrack.com) — visualize nested JSON as connected node graphs:

- **ER-style layout** — Objects and arrays rendered as linked nodes with labeled edges
- **Live sync** — Edit the graph and the JSON editor updates instantly (and vice versa)
- **Click to edit** — Select a node to edit values, add properties, add array items, or delete keys
- **Color previews** — Hex color values show inline swatches
- **Canvas controls** — Pan, zoom, minimap, and fit-to-view
- **Demo sample** — Load **Fruits (Diagram Demo)** from the examples dropdown to try it

### Manipulate

- **Visual editing** — Delete nodes, rename keys, and filter arrays in the tree
- **Convert** — Export JSON to CSV, TypeScript interfaces, Swift structs, or Kotlin data classes

### Postman (API client)

- **Send requests** — GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS with custom headers and body
- **CORS modes** — Auto (direct first, then CORS proxy fallback), Direct, or Proxy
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

### API Contract Studio (`Contracts` mode)

Collaborate on JSON API contracts without an account:

- **Inline Field Comments (`💬`) & Node Pinning (`📌`)** — Pin key fields and attach open/resolved review comments directly from **Tree View** and **Diagram View** nodes
- **Shareable 48h / 7-Day Contract Review Links (`?review=<id>`)** — Backed by private **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`), with required contract naming before sharing, **live `?since=` sync-on-save** across open tabs, and daily automatic **Vercel Cron** cleanup (`/api/cleanup` in `vercel.json`)
- **Schema & Breaking-Change Diff (`v1` vs `v2`)** — Side-by-side comparison classifying breaking (removed fields, incompatible types, became nullable) vs safe additive and non-breaking changes
- **One-Click Code & OpenAPI 3.1 Generators** — Generate **OpenAPI 3.1 YAML**, **TypeScript + Zod**, **Python Pydantic v2**, **Go struct**, and **Swift `Codable`** from any JSON payload
- **Mock Payload Generator** — Generate **Realistic** sample payloads or **Edge-Case Stress** payloads (`[]`, `null`, `""`, boundary values) and load straight into the canvas
- **Portable Exports** — Export a formatted **Markdown Contract Checklist** or download/import portable `.jsonlens-contract.json` snapshots

### General

- **Command Palette** — `⌘K` / `Ctrl+K` for quick actions (including Open Diagram View)
- **Themes & Replaceable Seasonal Backdrops** — Light (default), dark, and system themes, plus a registry-based seasonal backdrop system (`src/themes/seasonal/`) with **Christmas** (active default) and **Republic Day** (`?theme=republic-day`) pre-wired
- **Local-First Privacy** — JSON formatting, diffing, and code generation run in your browser; cloud persistence is opt-in only when you save a Contract Review link

## Quick Start

```bash
git clone https://github.com/shubhransh-gupta/jsonlens.git
cd jsonlens
npm install
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/)

For cloud contract sharing in local dev or production, configure `BLOB_READ_WRITE_TOKEN` (private Vercel Blob store; optional `CRON_SECRET` for `/api/cleanup`). Without `BLOB_READ_WRITE_TOKEN`, local dev (`vite-plugin-api.ts`) uses an in-memory fallback.

## Build & Test

```bash
npm run lint
npm test        # runs vitest run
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

## Tech Stack & Structure

- React 19 + TypeScript
- Vite + Vitest
- Tailwind CSS 4
- CodeMirror 6
- TanStack Virtual
- React Flow + dagre (diagram layout)
- Vercel Serverless + Vercel Blob (`@vercel/blob`)

```
api/
├── cleanup.ts              Vercel Cron expired-contract cleanup
├── health.ts               Storage & retention health check
├── contracts/              POST /api/contracts/save & GET /api/contracts/:id (?since=)
└── lib/                    Private Vercel Blob + memory fallback storage
src/
├── components/             Layout, ContractStudio, TreeView, GraphView, RequestBuilder, …
├── contracts/              Types, OpenAPI/code generators, diff, mocks, Markdown export, storage
├── themes/seasonal/        Replaceable seasonal backdrop registry (Christmas, Republic Day)
├── hooks/                  useJsonState, useApiClient, useKeyboardShortcuts
└── types/                  Core AppMode, ViewMode, and JSON types
```

## Privacy

🔒 **Your data stays in your browser.**

No accounts. No uploads. No tracking. API requests from the Postman tab are sent from your browser. **CORS: Auto** mode may route blocked requests through a third-party CORS proxy so you can read responses — use Direct mode if you prefer no proxy.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).

Built with ❤️ by [Shubhransh Gupta](https://github.com/shubhransh-gupta) as open source.
