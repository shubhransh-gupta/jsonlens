import { SEASONAL_THEMES, resolveSeasonalTheme } from './registry'
import type { SeasonalThemeId } from './types'

interface SeasonalBackdropProps {
  effectiveTheme?: 'light' | 'dark'
  themeOverride?: SeasonalThemeId
}

export function SeasonalBackdrop({
  effectiveTheme = 'dark',
  themeOverride,
}: SeasonalBackdropProps) {
  const themeId = themeOverride ?? resolveSeasonalTheme()
  const config = SEASONAL_THEMES[themeId]
  const ThemeComponent = config?.Component

  if (!ThemeComponent) return null

  return (
    <>
      <style>{`
        @keyframes seasonalSnowfall {
          0% { transform: translateY(-16px) translateX(0); opacity: 0; }
          10% { opacity: 0.85; }
          90% { opacity: 0.85; }
          100% { transform: translateY(105vh) translateX(24px); opacity: 0; }
        }
        @keyframes seasonalSantaGlide {
          0% { transform: translateX(-220px) translateY(0px); }
          50% { transform: translateX(48vw) translateY(-10px); }
          100% { transform: translateX(105vw) translateY(4px); }
        }
        @keyframes seasonalTwinkle {
          0%, 100% { opacity: 0.35; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes seasonalFlagWave {
          0%, 100% { transform: skewY(0deg); }
          50% { transform: skewY(-2deg); }
        }
        .seasonal-snowflake {
          animation-name: seasonalSnowfall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .seasonal-santa-glide {
          animation: seasonalSantaGlide 26s linear infinite;
        }
        .seasonal-twinkle {
          animation: seasonalTwinkle 1.8s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .seasonal-twinkle-delay {
          animation: seasonalTwinkle 1.8s ease-in-out 0.9s infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .seasonal-flag-wave {
          animation: seasonalFlagWave 2.4s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: left center;
        }
        @media (prefers-reduced-motion: reduce) {
          .seasonal-snowflake,
          .seasonal-santa-glide,
          .seasonal-twinkle,
          .seasonal-twinkle-delay,
          .seasonal-flag-wave {
            animation: none !important;
          }
        }
      `}</style>
      <ThemeComponent effectiveTheme={effectiveTheme} />
    </>
  )
}
