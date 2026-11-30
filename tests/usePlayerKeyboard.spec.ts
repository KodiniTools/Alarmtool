// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/composables/useAudioContext', () => ({
  useAudioContext: () => ({ initAudioContext: vi.fn(), closeAudioContext: vi.fn() }),
}))
vi.mock('@/composables/useOscillators', () => ({
  useOscillators: () => ({
    createOscillators: vi.fn(),
    runOscPattern: vi.fn(),
    stopOscillators: vi.fn(),
  }),
}))
vi.mock('@/composables/useToast', () => ({
  useToast: () => ({ success: vi.fn(), info: vi.fn(), error: vi.fn() }),
}))

import { usePlayer } from '@/composables/usePlayer'
import { useAlarmStore } from '@/stores/alarmStore'

// Ein Oszillator mit 1 s Durchlauf, alle anderen aus.
function setup() {
  const store = useAlarmStore()
  store.oscillators.forEach((o, i) => {
    o.enabled = i === 0
    o.pattern = '500,500'
  })
  return { store, player: usePlayer() }
}

describe('usePlayer Tastaturkürzel und Eingabefelder', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // Nachbildung des Chat-Widgets: Eingabefeld in einem Shadow Root. Von außen
  // melden activeElement und event.target nur das Host-Element.
  function shadowInput() {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const input = document.createElement('input')
    host.attachShadow({ mode: 'open' }).appendChild(input)
    input.focus()
    return { host, input }
  }

  it('Leertaste in einem Eingabefeld im Shadow DOM startet keinen Alarm', () => {
    const { store, player } = setup()
    const { input } = shadowInput()
    const event = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      composed: true,
      cancelable: true,
    })
    // Wie in der App: der Handler hängt am document und läuft während des Dispatch
    document.addEventListener('keydown', player.handleKeyboard)
    input.dispatchEvent(event)
    document.removeEventListener('keydown', player.handleKeyboard)
    expect(store.isPlaying).toBe(false)
    expect(event.defaultPrevented).toBe(false)
  })

  it('Leertaste auf der Seite startet weiterhin den Alarm', () => {
    const { store, player } = setup()
    const event = new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })
    document.body.dispatchEvent(event)
    player.handleKeyboard(event)
    expect(store.isPlaying).toBe(true)
    player.stopAlarm()
  })

  it('Buchstabe M in einem normalen Eingabefeld schaltet nicht stumm', () => {
    const { store, player } = setup()
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    const before = store.isMuted
    const event = new KeyboardEvent('keydown', { code: 'KeyM', key: 'm', bubbles: true })
    input.dispatchEvent(event)
    player.handleKeyboard(event)
    expect(store.isMuted).toBe(before)
  })
})
