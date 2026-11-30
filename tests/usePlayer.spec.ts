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

// Ein Oszillator mit 1 s Durchlauf (500 an, 500 aus), alle anderen aus.
function setup() {
  const store = useAlarmStore()
  store.oscillators.forEach((o, i) => {
    o.enabled = i === 0
    o.pattern = '500,500'
  })
  return { store, player: usePlayer() }
}

describe('usePlayer Loop (B1)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })
  afterEach(() => {
    usePlayer().stopAlarm()
    vi.useRealTimers()
  })

  it('Loop ist standardmäßig an und der Alarm läuft weiter', () => {
    const { store, player } = setup()
    expect(store.isLooping).toBe(true)
    player.startAlarm()
    vi.advanceTimersByTime(10_000)
    expect(store.isPlaying).toBe(true)
  })

  it('ohne Loop endet der Alarm nach einem Durchlauf', () => {
    const { store, player } = setup()
    player.toggleLoop()
    expect(store.isLooping).toBe(false)
    player.startAlarm()
    vi.advanceTimersByTime(900)
    expect(store.isPlaying).toBe(true)
    vi.advanceTimersByTime(100)
    expect(store.isPlaying).toBe(false)
    expect(store.isAlarmRunning).toBe(false)
  })

  it('ohne Loop läuft der Alarm während einer Aufnahme weiter', () => {
    const { store, player } = setup()
    player.toggleLoop()
    player.startAlarm()
    store.isRecording = true
    vi.advanceTimersByTime(3_000)
    expect(store.isPlaying).toBe(true)
    store.isRecording = false
    vi.advanceTimersByTime(1_000)
    expect(store.isPlaying).toBe(false)
  })

  it('Pause hält den Durchlauf an', () => {
    const { store, player } = setup()
    player.toggleLoop()
    player.startAlarm()
    vi.advanceTimersByTime(500)
    player.pauseAlarm()
    vi.advanceTimersByTime(5_000)
    expect(store.isPlaying).toBe(true)
    player.resumeAlarm()
    vi.advanceTimersByTime(500)
    expect(store.isPlaying).toBe(false)
  })
})
