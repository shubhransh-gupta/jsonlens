const TOOLS = [
  {
    title: 'JSON Formatter & Beautifier',
    description: 'Pretty print and beautify JSON online instantly. Format messy JSON with one click — supports 2-space, 4-space, or tab indentation.',
  },
  {
    title: 'JSON Validator & Checker',
    description: 'Validate JSON syntax in real time. Find errors with exact line and column numbers. Optional JSON Schema validation built in.',
  },
  {
    title: 'JSON Viewer & Tree Explorer',
    description: 'Explore nested JSON with an interactive tree view. Search keys and values, copy paths, and inspect any node.',
  },
  {
    title: 'JSON Diagram Graph',
    description: 'Visualize JSON as an interactive ER diagram — like JSON Crack. Drag, resize, and edit nodes live.',
  },
  {
    title: 'JSON Compare & Diff',
    description: 'Compare two JSON documents side by side. Highlight added, removed, and changed keys instantly.',
  },
  {
    title: 'JSON Transform & Minify',
    description: 'Minify JSON, sort keys, flatten or unflatten objects, remove nulls, and escape or unescape strings.',
  },
  {
    title: 'JSON to CSV & Code Export',
    description: 'Convert JSON arrays to CSV. Export TypeScript interfaces, Swift structs, and Kotlin data classes.',
  },
  {
    title: 'API JSON Client',
    description: 'Send API requests, preview HTML and JSON responses, import cURL commands — a free Postman alternative.',
  },
]

const FAQ = [
  {
    q: 'Is JSONLens a free JSON formatter?',
    a: 'Yes. JSONLens is a completely free online JSON formatter, beautifier, and validator. No signup, no limits, no upload to servers.',
  },
  {
    q: 'Does my JSON data stay private?',
    a: 'Absolutely. JSONLens runs 100% in your browser. Your JSON is never sent to any server.',
  },
  {
    q: 'Can I use JSONLens as a JSON Crack alternative?',
    a: 'Yes. JSONLens includes an interactive diagram view to visualize JSON as node graphs, with drag, resize, and live editing.',
  },
]

export function SeoSection() {
  return (
    <section
      aria-labelledby="json-tools-heading"
      className="border-t border-white/5 bg-white/[0.02]"
    >
      <div className="max-w-[1600px] mx-auto px-4 py-10 md:py-14">
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h2 id="json-tools-heading" className="text-lg md:text-xl font-semibold text-zinc-300 tracking-tight">
            Free Online JSON Tools — Formatter, Validator, Viewer &amp; More
          </h2>
          <p className="mt-2 text-sm text-zinc-500 leading-relaxed">
            JSONLens is an all-in-one JSON playground for developers. Format JSON, validate syntax,
            visualize nested data, compare diffs, and test APIs — free, fast, and private.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
          {TOOLS.map(({ title, description }) => (
            <article
              key={title}
              className="glass rounded-xl p-4 border border-white/5"
            >
              <h3 className="text-xs font-semibold text-indigo-400 mb-1.5">{title}</h3>
              <p className="text-[11px] text-zinc-500 leading-relaxed">{description}</p>
            </article>
          ))}
        </div>

        <div className="max-w-2xl mx-auto">
          <h3 className="text-sm font-semibold text-zinc-400 text-center mb-4">Frequently Asked Questions</h3>
          <dl className="space-y-3">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="glass rounded-lg px-4 py-3 border border-white/5">
                <dt className="text-xs font-medium text-zinc-300">{q}</dt>
                <dd className="text-[11px] text-zinc-500 mt-1 leading-relaxed">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
