// Prüft gespeicherte oder importierte Klang-Einstellungen (localStorage, JSON-Datei),
// bevor sie in den Store gelangen: Aufbau, bekannte Typen und Wertebereiche.

import { WAVE_TYPES } from './waveforms'
import { FILTER_DEFAULTS, filterLimits } from './filterConfig'
import {
  DEFAULT_FILTER,
  DEFAULT_OSCILLATOR,
  OSCILLATOR_COUNT,
  type FilterSettings,
  type OscParams,
} from './oscillatorDefaults'

/** Geprüfte Einstellungen: Filter vollständig, genau OSCILLATOR_COUNT Oszillatoren. */
export interface ValidSoundSettings {
  globalFilter: FilterSettings
  /** `enabled` nur, wenn die Quelle es enthält (ältere Dateien nicht) */
  oscillators: (OscParams & { enabled?: boolean })[]
}

/** Wertebereiche der Oszillator-Regler (OscillatorItem.vue). */
export const OSC_LIMITS: Readonly<
  Record<Exclude<keyof OscParams, 'waveType' | 'pattern'>, [number, number]>
> = Object.freeze({
  frequency: [50, 2000],
  volume: [0, 1],
  pan: [-1, 1],
  attack: [0, 2000],
  decay: [0, 2000],
  sustain: [0, 1],
  release: [0, 2000],
})

const FILTER_TYPES = ['none', ...Object.keys(FILTER_DEFAULTS)]
const WAVE_VALUES = WAVE_TYPES.map((w) => w.value)

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function clamp(v: unknown, [min, max]: [number, number], fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
}

function sanitizeFilter(raw: unknown): FilterSettings {
  if (!isObject(raw)) return { ...DEFAULT_FILTER }
  const type = FILTER_TYPES.includes(raw.type as string)
    ? (raw.type as string)
    : DEFAULT_FILTER.type
  const limits = filterLimits(type)
  return {
    type,
    frequency: clamp(raw.frequency, [limits.freqMin, limits.freqMax], DEFAULT_FILTER.frequency),
    Q: clamp(raw.Q, [limits.qMin, limits.qMax], DEFAULT_FILTER.Q),
    // Fehlt in Dateien vor dem Hall-Regler: dann gilt die Grundeinstellung
    reverb: clamp(raw.reverb, [0, 1], DEFAULT_FILTER.reverb),
  }
}

function sanitizeOscillator(raw: Record<string, unknown>): OscParams & { enabled?: boolean } {
  const osc: OscParams & { enabled?: boolean } = {
    waveType: WAVE_VALUES.includes(raw.waveType as string)
      ? (raw.waveType as string)
      : DEFAULT_OSCILLATOR.waveType,
    frequency: clamp(raw.frequency, OSC_LIMITS.frequency, DEFAULT_OSCILLATOR.frequency),
    volume: clamp(raw.volume, OSC_LIMITS.volume, DEFAULT_OSCILLATOR.volume),
    pan: clamp(raw.pan, OSC_LIMITS.pan, DEFAULT_OSCILLATOR.pan),
    attack: clamp(raw.attack, OSC_LIMITS.attack, DEFAULT_OSCILLATOR.attack),
    decay: clamp(raw.decay, OSC_LIMITS.decay, DEFAULT_OSCILLATOR.decay),
    sustain: clamp(raw.sustain, OSC_LIMITS.sustain, DEFAULT_OSCILLATOR.sustain),
    release: clamp(raw.release, OSC_LIMITS.release, DEFAULT_OSCILLATOR.release),
    pattern: typeof raw.pattern === 'string' ? raw.pattern : DEFAULT_OSCILLATOR.pattern,
  }
  if (typeof raw.enabled === 'boolean') osc.enabled = raw.enabled
  return osc
}

/**
 * Prüft Einstellungen aus localStorage oder einer JSON-Datei. Gibt null zurück, wenn
 * der Aufbau nicht passt (kein Objekt, keine Liste mit genau OSCILLATOR_COUNT
 * Oszillator-Objekten). Einzelne Werte außerhalb des Bereichs werden begrenzt,
 * fehlende oder unbekannte durch die Grundeinstellung ersetzt.
 */
export function sanitizeSoundSettings(raw: unknown): ValidSoundSettings | null {
  if (!isObject(raw)) return null
  const list = raw.oscillators
  if (!Array.isArray(list) || list.length !== OSCILLATOR_COUNT || !list.every(isObject)) {
    return null
  }
  return {
    globalFilter: sanitizeFilter(raw.globalFilter),
    oscillators: list.map((o) => sanitizeOscillator(o as Record<string, unknown>)),
  }
}
