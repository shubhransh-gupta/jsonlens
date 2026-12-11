import type { SeasonalThemeProps } from './types'

const SNOWFLAKES = [
  { left: '6%', delay: '0s', duration: '11s', size: 5 },
  { left: '14%', delay: '2.5s', duration: '13s', size: 4 },
  { left: '24%', delay: '1s', duration: '10s', size: 6 },
  { left: '35%', delay: '4s', duration: '14s', size: 4 },
  { left: '46%', delay: '0.5s', duration: '12s', size: 5 },
  { left: '58%', delay: '3s', duration: '11s', size: 6 },
  { left: '68%', delay: '1.8s', duration: '13s', size: 4 },
  { left: '78%', delay: '5s', duration: '10s', size: 5 },
  { left: '88%', delay: '2s', duration: '12s', size: 6 },
  { left: '95%', delay: '3.5s', duration: '14s', size: 4 },
]

export function ChristmasTheme({ effectiveTheme = 'dark' }: SeasonalThemeProps) {
  const isLight = effectiveTheme === 'light'
  const flakeColor = isLight ? 'rgba(99, 102, 241, 0.35)' : 'rgba(255, 255, 255, 0.45)'

  return (
    <div
      data-testid="seasonal-christmas"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Gently falling snowflakes */}
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="seasonal-snowflake absolute -top-4 rounded-full"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            backgroundColor: flakeColor,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
          }}
        />
      ))}

      {/* Gliding Santa & Sleigh */}
      <div
        className="seasonal-santa-glide absolute top-16 left-0 opacity-30 dark:opacity-35"
        aria-label="Santa and sleigh"
      >
        <svg width="210" height="72" viewBox="0 0 210 72" fill="none">
          <title>Santa and Sleigh</title>
          {/* Reindeer silhouette */}
          <g fill="#a16207">
            <ellipse cx="168" cy="40" rx="14" ry="7" />
            <circle cx="183" cy="30" r="5" />
            <path d="M185 26 L191 18 M185 26 L181 18" stroke="#a16207" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="188" cy="30" r="2" fill="#ef4444" />
            <path d="M158 46 L154 58 M165 46 L166 58 M174 46 L178 58" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Reins */}
          <path d="M108 38 Q134 44 156 38" stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="3 2" />
          {/* Sleigh */}
          <path d="M40 46 Q42 58 60 58 L98 58 Q112 58 116 44 L106 42 L94 48 L52 48 Z" fill="#dc2626" />
          <path d="M36 62 L114 62 Q122 62 124 56" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          {/* Santa */}
          <circle cx="76" cy="34" r="9" fill="#dc2626" />
          <circle cx="76" cy="23" r="6" fill="#fde68a" />
          <path d="M70 21 Q76 11 84 20 Z" fill="#dc2626" />
          <circle cx="85" cy="19" r="2.2" fill="#ffffff" />
          <path d="M71 26 Q76 32 81 26" fill="#ffffff" />
        </svg>
      </div>

      {/* Animated Christmas Tree & Wrapped Gifts (bottom-right) */}
      <div
        className="absolute bottom-4 right-6 opacity-35 dark:opacity-45"
        aria-label="Christmas tree and gifts"
      >
        <svg width="170" height="195" viewBox="0 0 170 195" fill="none">
          <title>Christmas Tree and Wrapped Gifts</title>
          {/* Trunk */}
          <rect x="76" y="152" width="18" height="24" rx="2" fill="#78350f" />
          {/* Tree tiers */}
          <polygon points="85,14 48,70 122,70" fill="#15803d" />
          <polygon points="85,48 36,112 134,112" fill="#166534" />
          <polygon points="85,84 24,154 146,154" fill="#14532d" />
          {/* Star on top */}
          <polygon
            points="85,3 88,11 97,11 90,16 92,24 85,19 78,24 80,16 73,11 82,11"
            fill="#fbbf24"
          />
          {/* Twinkling lights */}
          <circle className="seasonal-twinkle" cx="85" cy="44" r="3.5" fill="#ef4444" />
          <circle className="seasonal-twinkle-delay" cx="68" cy="64" r="3.5" fill="#fbbf24" />
          <circle className="seasonal-twinkle" cx="102" cy="64" r="3.5" fill="#38bdf8" />
          <circle className="seasonal-twinkle-delay" cx="56" cy="98" r="3.5" fill="#f472b6" />
          <circle className="seasonal-twinkle" cx="86" cy="96" r="3.5" fill="#fbbf24" />
          <circle className="seasonal-twinkle-delay" cx="114" cy="100" r="3.5" fill="#ef4444" />
          <circle className="seasonal-twinkle" cx="46" cy="136" r="3.5" fill="#38bdf8" />
          <circle className="seasonal-twinkle-delay" cx="76" cy="134" r="3.5" fill="#ef4444" />
          <circle className="seasonal-twinkle" cx="104" cy="138" r="3.5" fill="#fbbf24" />
          <circle className="seasonal-twinkle-delay" cx="126" cy="138" r="3.5" fill="#34d399" />

          {/* Wrapped Gifts underneath */}
          <g>
            <rect x="28" y="158" width="28" height="24" rx="2" fill="#dc2626" />
            <rect x="40" y="158" width="4" height="24" fill="#fbbf24" />
            <rect x="28" y="168" width="28" height="4" fill="#fbbf24" />
          </g>
          <g>
            <rect x="62" y="164" width="24" height="18" rx="2" fill="#2563eb" />
            <rect x="72" y="164" width="4" height="18" fill="#f8fafc" />
            <rect x="62" y="171" width="24" height="4" fill="#f8fafc" />
          </g>
          <g>
            <rect x="104" y="156" width="32" height="26" rx="2" fill="#059669" />
            <rect x="118" y="156" width="4" height="26" fill="#f43f5e" />
            <rect x="104" y="167" width="32" height="4" fill="#f43f5e" />
          </g>
        </svg>
      </div>
    </div>
  )
}
