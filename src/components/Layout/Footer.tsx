import { SITE_URL } from '../../seo/site'

export function Footer() {
  return (
    <footer className="border-t border-white/5 py-4 px-4 text-center">
      <p className="text-xs text-zinc-600">
        Built with ❤️ by{' '}
        <a
          href="https://github.com/shubhransh-gupta"
          className="hover:text-zinc-400 transition-colors"
          rel="author"
        >
          Shubhransh Gupta
        </a>{' '}
        as open source.
      </p>
      <p className="text-[10px] text-zinc-700 mt-1.5">
        Free JSON formatter · JSON validator · JSON viewer ·{' '}
        <a href={SITE_URL} className="hover:text-zinc-500 transition-colors">
          JSONLens
        </a>
      </p>
    </footer>
  )
}
