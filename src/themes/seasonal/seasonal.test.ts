import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DEFAULT_SEASONAL_THEME, resolveSeasonalTheme } from './registry'
import { SeasonalBackdrop } from './SeasonalBackdrop'

describe('Seasonal Theme system', () => {
  it('defaults to christmas and renders Santa, Christmas tree, and gifts', () => {
    expect(DEFAULT_SEASONAL_THEME).toBe('christmas')
    expect(resolveSeasonalTheme('')).toBe('christmas')
    expect(resolveSeasonalTheme('?theme=unknown')).toBe('christmas')

    const html = renderToStaticMarkup(createElement(SeasonalBackdrop, { themeOverride: 'christmas' }))
    expect(html).toContain('data-testid="seasonal-christmas"')
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('Santa and Sleigh')
    expect(html).toContain('Christmas Tree and Wrapped Gifts')
  })

  it('switches to republic-day and renders Red Fort, Indian flag, and PM hoisting flag', () => {
    expect(resolveSeasonalTheme('?theme=republic-day')).toBe('republic-day')

    const html = renderToStaticMarkup(
      createElement(SeasonalBackdrop, { themeOverride: 'republic-day' })
    )
    expect(html).toContain('data-testid="seasonal-republic-day"')
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('Red Fort with Indian Flag and PM Hoisting Flag')
  })

  it('renders nothing when theme is none', () => {
    expect(resolveSeasonalTheme('?theme=none')).toBe('none')

    const html = renderToStaticMarkup(createElement(SeasonalBackdrop, { themeOverride: 'none' }))
    expect(html).toBe('')
  })
})
