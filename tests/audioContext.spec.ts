// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/composables/useReverbImpulse', () => ({ createReverbImpulse: () => null }))

import { useAudioContext } from '@/composables/useAudioContext'
import { useAlarmStore } from '@/stores/alarmStore'

/** Minimaler Web-Audio-Ersatz, der nur die Verbindungen der Knoten festhält. */
class FakeNode {
  outputs: FakeNode[] = []
  gain = { value: 1, setValueAtTime: vi.fn((v: number) => (this.gain.value = v)) }
  frequency = { setValueAtTime: vi.fn() }
  Q = { setValueAtTime: vi.fn() }
  delayTime = { value: 0 }
  type = ''
  buffer = null
  constructor(readonly kind: string) {}
  connect(target: FakeNode) {
    this.outputs.push(target)
    return target
  }
}

class FakeAudioContext {
  currentTime = 0
  state = 'running'
  destination = new FakeNode('destination')
  createGain = () => new FakeNode('gain')
  createBiquadFilter = () => new FakeNode('filter')
  createDelay = () => new FakeNode('delay')
  createConvolver = () => new FakeNode('convolver')
  close = () => Promise.resolve()
  resume = vi.fn()
}

describe('useAudioContext – Direktsignal und Hall (B7)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('AudioContext', FakeAudioContext)
  })
  afterEach(() => {
    useAudioContext().closeAudioContext()
    vi.unstubAllGlobals()
  })

  it('führt den Klang ohne Verzögerung zum Ausgang und mischt Echo/Hall dazu', () => {
    const store = useAlarmStore()
    useAudioContext().initAudioContext()
    const filter = store.filterNode as unknown as FakeNode
    const out = store.finalOutputNode as unknown as FakeNode
    const wet = store.wetGainNode as unknown as FakeNode

    // Direktsignal: Filter -> Ausgang, ohne Delay dazwischen
    expect(filter.outputs).toContain(out)
    // Effektweg: Filter -> Delay -> … -> Wet -> Ausgang
    expect(filter.outputs).toContain(store.delayNode)
    expect((store.effectsOut as unknown as FakeNode).outputs).toEqual([wet])
    expect(wet.outputs).toEqual([out])
    expect(wet.gain.value).toBe(0.3)
  })

  it('der Hall-Anteil folgt den Einstellungen, auch vor dem Start', () => {
    const store = useAlarmStore()
    const { initAudioContext, updateFilter } = useAudioContext()
    updateFilter({ reverb: 0 })
    initAudioContext()
    const wet = store.wetGainNode as unknown as FakeNode
    expect(wet.gain.value).toBe(0)

    updateFilter({ reverb: 0.8 })
    expect(wet.gain.value).toBe(0.8)
    expect(store.filterSettings.reverb).toBe(0.8)
  })
})
