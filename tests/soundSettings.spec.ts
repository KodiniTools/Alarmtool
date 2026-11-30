import { describe, it, expect } from 'vitest'
import { sanitizeSoundSettings } from '@/lib/soundSettings'
import { DEFAULT_OSCILLATOR, OSCILLATOR_COUNT } from '@/lib/oscillatorDefaults'

const oscs = (patch: Record<string, unknown> = {}) =>
  Array.from({ length: OSCILLATOR_COUNT }, () => ({ ...DEFAULT_OSCILLATOR, ...patch }))

describe('sanitizeSoundSettings', () => {
  it('lehnt falschen Aufbau ab (B10)', () => {
    expect(sanitizeSoundSettings(null)).toBeNull()
    expect(sanitizeSoundSettings([])).toBeNull()
    expect(sanitizeSoundSettings({})).toBeNull()
    expect(sanitizeSoundSettings({ oscillators: oscs().slice(0, 11) })).toBeNull()
    expect(sanitizeSoundSettings({ oscillators: [...oscs().slice(0, 11), 'x'] })).toBeNull()
  })

  it('begrenzt Werte und ersetzt Unbekanntes durch Grundeinstellungen', () => {
    const res = sanitizeSoundSettings({
      globalFilter: { type: 'bogus', frequency: 99999, Q: -3 },
      oscillators: oscs({
        volume: 5,
        frequency: 20000,
        pan: -7,
        waveType: 'noise',
        attack: 'x',
        pattern: 3,
      }),
    })!
    // reverb fehlt in älteren Dateien: Grundeinstellung
    expect(res.globalFilter).toEqual({ type: 'none', frequency: 20000, Q: 0.1, reverb: 0.3 })
    expect(
      sanitizeSoundSettings({ oscillators: oscs(), globalFilter: { reverb: 7 } })!.globalFilter
        .reverb
    ).toBe(1)
    const o = res.oscillators[0]
    expect(o).toMatchObject({
      volume: 1,
      frequency: 2000,
      pan: -1,
      waveType: 'sine',
      attack: 20,
      pattern: '1500,300',
    })
  })

  it('übernimmt den Ein/Aus-Zustand nur, wenn er gespeichert ist (B2)', () => {
    const withState = sanitizeSoundSettings({ oscillators: oscs({ enabled: true }) })!
    expect(withState.oscillators.every((o) => o.enabled === true)).toBe(true)
    const old = sanitizeSoundSettings({ oscillators: oscs() })!
    expect(old.oscillators.every((o) => !('enabled' in o))).toBe(true)
  })

  it('ergänzt fehlende Hüllkurvenwerte älterer Dateien', () => {
    const legacy = oscs().map(({ decay: _d, sustain: _s, ...rest }) => rest)
    const res = sanitizeSoundSettings({ oscillators: legacy })!
    expect(res.oscillators[0].decay).toBe(DEFAULT_OSCILLATOR.decay)
    expect(res.oscillators[0].sustain).toBe(DEFAULT_OSCILLATOR.sustain)
  })
})
