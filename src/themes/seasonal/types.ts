import type { ComponentType } from 'react'

export type SeasonalThemeId = 'none' | 'christmas' | 'republic-day'

export interface SeasonalThemeProps {
  effectiveTheme?: 'light' | 'dark'
}

export interface SeasonalThemeConfig {
  id: SeasonalThemeId
  label: string
  Component: ComponentType<SeasonalThemeProps> | null
}
