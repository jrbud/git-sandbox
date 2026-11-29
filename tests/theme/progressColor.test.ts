import { describe, expect, it } from 'vitest'
import { progressColor } from '../../src/theme/progressColor'
import { contrastRatio, THEMES, type ThemeName } from '../../src/theme/tokens'

describe('progressColor', () => {
  it('is grey with nothing done, yellow when partly done, green when all done', () => {
    expect(progressColor(0, 4)).toBe('var(--color-text-muted)')
    expect(progressColor(1, 4)).toBe('var(--color-progress)')
    expect(progressColor(3, 4)).toBe('var(--color-progress)')
    expect(progressColor(4, 4)).toBe('var(--color-success)')
  })

  it.each(['dark', 'light'] as ThemeName[])('stays readable (4.5:1) in the %s theme', (name) => {
    const t = THEMES[name]
    for (const color of [t.textMuted, t.progress, t.success]) {
      for (const background of [t.bg, t.surface, t.surfaceAlt]) {
        expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
