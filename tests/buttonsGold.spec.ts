/**
 * Hellgoldene Buttons (src/styles/kodini/buttons-gold.css): rechnet die
 * Kontrastwerte der --ds-btn-*-Tokens nach WCAG 2.2 nach, damit eine spätere
 * Farbänderung die Barrierefreiheit nicht unbemerkt bricht.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8')
const layer = readFileSync(join(ROOT, 'src/styles/kodini/buttons-gold.css'), 'utf8')
const main = readFileSync(join(ROOT, 'src/styles/main.css'), 'utf8')

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Deklarationen eines Blocks (:root bzw. Light) als Map Name → Wert. */
function block(selector: string): Record<string, string> {
  const start = tokens.indexOf(`\n${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  const text = tokens.slice(start, tokens.indexOf('\n}', start))
  return Object.fromEntries(
    [...text.matchAll(/(--ds-[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
  )
}

const themes = { dark: block(':root'), light: block("[data-theme='light']") }
const GOLD_TOKENS = [
  '--ds-btn-gold',
  '--ds-btn-gold-grad',
  '--ds-btn-gold-hover',
  '--ds-btn-gold-grad-hover',
  '--ds-btn-gold-pressed',
]
const stops = (t: Record<string, string>) =>
  GOLD_TOKENS.flatMap((name) => t[name]?.match(/#[0-9a-f]{6}/gi) ?? [])

describe('Hellgoldene Buttons — Kontrast nach WCAG 2.2', () => {
  it.each(Object.entries(themes))(
    '%s: Schrift bzw. Umriss --ds-btn-ink ≥ 6,8:1 auf jedem Goldstopp',
    (_, t) => {
      expect(t['--ds-btn-ink']).toBe('#2a1a04')
      const all = stops(t)
      expect(all.length).toBeGreaterThanOrEqual(9)
      for (const stop of all)
        expect(contrast(t['--ds-btn-ink'], stop), stop).toBeGreaterThanOrEqual(6.75)
    }
  )

  it('Dark: dunkle Schrift ohne Umriss', () => {
    expect(themes.dark['--ds-btn-text']).toBe('#2a1a04')
    expect(layer).not.toMatch(/^:root body[^{]*\{[^}]*-webkit-text-stroke: 2px/m)
  })

  it('Light: weiße Schrift mit 1 px sichtbarem Umriss (2 px Strich hinter der Füllung)', () => {
    expect(themes.light['--ds-btn-text']).toBe('#ffffff')
    expect(contrast('#ffffff', themes.light['--ds-btn-ink'])).toBeGreaterThan(16)
    expect(layer).toMatch(
      /:root\[data-theme='light'\] body \.btn,[^{]*\{\s*-webkit-text-stroke: 2px var\(--ds-btn-ink\);\s*paint-order: stroke fill;/
    )
  })

  it('Light: Rahmen --ds-btn-border hebt sich von allen hellen Flächen mit ≥ 3:1 ab (1.4.11)', () => {
    const border = themes.light['--ds-btn-border']
    expect(border).toBe('#7a5218')
    for (const surface of ['--ds-surface-0', '--ds-surface-1', '--ds-surface-2', '--ds-surface-3'])
      expect(contrast(border, themes.light[surface]), surface).toBeGreaterThanOrEqual(3)
    expect(contrast(border, themes.light['--ds-surface-0'])).toBeGreaterThanOrEqual(6.3)
  })

  it('Dark: Goldfläche hebt sich von allen dunklen Flächen mit ≥ 3:1 ab (1.4.11)', () => {
    for (const surface of ['--ds-surface-0', '--ds-surface-1', '--ds-surface-2', '--ds-surface-3'])
      for (const stop of stops(themes.dark))
        expect(contrast(stop, themes.dark[surface]), `${stop} / ${surface}`).toBeGreaterThanOrEqual(
          3
        )
  })

  it('wird nach den Etappen-Schichten importiert und deckt Fokus, Gedrückt und Disabled ab', () => {
    expect(main.indexOf("'./kodini/buttons-gold.css'")).toBeGreaterThan(
      main.indexOf("'./kodini/stage4-tool.css'")
    )
    expect(layer).toContain(':focus-visible')
    expect(layer).toContain("[aria-pressed='true']")
    expect(layer).toContain(':disabled')
    expect(layer).toContain('forced-colors: active')
  })
})
