import type { SeasonalThemeProps } from './types'

export function RepublicDayTheme(_props: SeasonalThemeProps) {
  return (
    <div
      data-testid="seasonal-republic-day"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle tricolour top ribbon accent */}
      <div className="absolute top-0 inset-x-0 h-1 flex opacity-60">
        <div className="flex-1 bg-[#FF9933]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#138808]" />
      </div>

      {/* Red Fort (Lal Qila) + Indian Tricolour Flag + PM Hoisting/Saluting */}
      <div
        className="absolute bottom-0 right-6 opacity-35 dark:opacity-45"
        aria-label="Red Fort with Indian Tricolour flag and PM hoisting flag"
      >
        <svg width="280" height="210" viewBox="0 0 280 210" fill="none">
          <title>Red Fort with Indian Flag and PM Hoisting Flag</title>

          {/* Flagpole */}
          <rect x="138" y="22" width="4" height="96" fill="#d4d4d8" />
          <circle cx="140" cy="20" r="3.5" fill="#fbbf24" />

          {/* Waving Indian Tricolour Flag */}
          <g className="seasonal-flag-wave">
            <rect x="142" y="24" width="54" height="11" fill="#FF9933" />
            <rect x="142" y="35" width="54" height="11" fill="#FFFFFF" />
            <rect x="142" y="46" width="54" height="11" fill="#138808" />
            {/* Ashoka Chakra */}
            <circle cx="169" cy="40.5" r="4.5" stroke="#000080" strokeWidth="1.2" fill="none" />
            <circle cx="169" cy="40.5" r="1" fill="#000080" />
          </g>

          {/* PM Hoisting / Saluting the Flag on Rampart */}
          <g fill="#e4e4e7">
            <circle cx="122" cy="92" r="4.5" />
            <path d="M116 98 Q122 96 128 98 L129 116 L115 116 Z" />
            {/* Raised arm hoisting/saluting */}
            <path d="M127 100 L138 88" stroke="#e4e4e7" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Red Fort (Lal Qila) Ramparts, Domes & Minarets */}
          <g fill="#991b1b">
            {/* Main wall */}
            <rect x="20" y="136" width="240" height="74" rx="2" />
            {/* Battlements */}
            <rect x="24" y="128" width="12" height="10" />
            <rect x="44" y="128" width="12" height="10" />
            <rect x="64" y="128" width="12" height="10" />
            <rect x="204" y="128" width="12" height="10" />
            <rect x="224" y="128" width="12" height="10" />
            <rect x="244" y="128" width="12" height="10" />
            {/* Central rampart */}
            <rect x="96" y="116" width="88" height="22" />
            {/* Left & Right domes */}
            <path d="M52 136 Q66 112 80 136 Z" fill="#b91c1c" />
            <path d="M200 136 Q214 112 228 136 Z" fill="#b91c1c" />
            {/* Archway (Lahori Gate) */}
            <path d="M124 210 L124 170 Q140 150 156 170 L156 210 Z" fill="#450a0a" />
          </g>
        </svg>
      </div>
    </div>
  )
}
