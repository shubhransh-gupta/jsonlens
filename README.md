# JSONLens

> **See your JSON differently.**

JSONLens is a fast, privacy-first JSON visualization and transformation playground for developers. Paste JSON and instantly understand it — no account, no backend, no tracking.

**Live demo:** [https://shubhransh-gupta.github.io/jsonlens/](https://shubhransh-gupta.github.io/jsonlens/)

## Features

- **Pretty Print** — Beautifully formatted JSON with syntax highlighting
- **Tree View** — Interactive expandable tree with copy path/value/JSON actions
- **Table View** — Auto-convert arrays to sortable, searchable tables with CSV export
- **Raw View** — See your input exactly as pasted
- **Transform Tools** — Minify, sort keys, flatten/unflatten, remove nulls, escape/unescape
- **Compare Mode** — Side-by-side JSON diff with added/removed/changed highlighting
- **Validation** — Real-time JSON validation with optional JSON Schema support
- **Search** — Find keys and values across the tree
- **Statistics** — Keys, arrays, depth, size, and type counts
- **Depth Map** — Visual nesting representation
- **Command Palette** — `⌘K` / `Ctrl+K` for quick actions
- **URL Import** — Fetch JSON from APIs (CORS permitting)
- **Large JSON** — Virtualized rendering for big payloads
- **Themes** — Dark (default), light, and system
- **100% Client-Side** — Your JSON never leaves your browser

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

🔒 **Your JSON stays in your browser.**

No accounts. No uploads. No tracking of your JSON. URL fetching is subject to browser CORS rules — we do not proxy requests through a server.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).
