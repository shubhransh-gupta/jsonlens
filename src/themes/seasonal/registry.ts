import { ChristmasTheme } from './ChristmasTheme'
import { RepublicDayTheme } from './RepublicDayTheme'
import type { SeasonalThemeConfig, SeasonalThemeId } from './types'

// Single-line switch for future seasonal events: 'none' | 'christmas' | 'republic-day'
export const DEFAULT_SEASONAL_THEME: SeasonalThemeId = 'christmas'

export const SEASONAL_THEMES: Record<SeasonalThemeId, SeasonalThemeConfig> = {
  none: {
    id: 'none',
    label: 'None',
    Component: null,
  },
  christmas: {
    id: 'christmas',
    label: 'Christmas',
    Component: ChristmasTheme,
  },
  'republic-day': {
    id: 'republic-day',
    label: 'Republic Day',
    Component: RepublicDayTheme,
  },
}

export function resolveSeasonalTheme(search?: string): SeasonalThemeId {
  const query =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : ''
  if (query) {
    const param = new URLSearchParams(query).get('theme')
    if (param && param in SEASONAL_THEMES) {
      return param as SeasonalThemeId
    }
  }
  return DEFAULT_SEASONAL_THEME
}
