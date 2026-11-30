// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const restartAlarm = vi.fn()
vi.mock('@/composables/usePlayer', () => ({ usePlayer: () => ({ restartAlarm }) }))

import SettingsPanel from '@/components/SettingsPanel.vue'
import { useAlarmStore } from '@/stores/alarmStore'
import { _resetHistoryForTests } from '@/composables/useUndoRedo'

function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  _resetHistoryForTests()
  const w = mount(SettingsPanel, { global: { plugins: [pinia] } })
  const items = w.findAll('.settings-menu-item')
  return { w, store: useAlarmStore(), save: items[0], load: items[1] }
}

describe('SettingsPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('speichert und lädt den Ein/Aus-Zustand der Oszillatoren (B2)', async () => {
    const { store, save, load } = setup()
    store.updateOscillator(7, { enabled: true })
    store.updateOscillator(0, { enabled: false })
    await save.trigger('click')
    const saved = JSON.parse(localStorage.getItem('alarmToolSettings')!)
    expect(saved.oscillators[7].enabled).toBe(true)

    store.updateOscillator(7, { enabled: false })
    store.updateOscillator(0, { enabled: true })
    await load.trigger('click')
    expect(store.oscillators[7].enabled).toBe(true)
    expect(store.oscillators[0].enabled).toBe(false)
    expect(restartAlarm).not.toHaveBeenCalled()
  })

  it('lässt bei älteren Dateien ohne Ein/Aus-Zustand die Auswahl stehen', async () => {
    const { store, load } = setup()
    const { DEFAULT_OSCILLATOR } = await import('@/lib/oscillatorDefaults')
    localStorage.setItem(
      'alarmToolSettings',
      JSON.stringify({
        oscillators: Array.from({ length: 12 }, () => ({ ...DEFAULT_OSCILLATOR, frequency: 900 })),
      })
    )
    await load.trigger('click')
    expect(store.oscillators[0].frequency).toBe(900)
    expect(store.oscillators.filter((o) => o.enabled)).toHaveLength(3)
  })

  it('startet einen laufenden Alarm mit den geladenen Werten neu (B3)', async () => {
    const { store, save, load } = setup()
    await save.trigger('click')
    store.isPlaying = true
    store.activePresetKey = 'preset_scifi_name'
    await load.trigger('click')
    expect(restartAlarm).toHaveBeenCalledTimes(1)
    expect(store.activePresetKey).toBeNull()
  })

  it('weist ungültige gespeicherte Daten ab, ohne den Klang zu ändern (B10)', async () => {
    const { store, load } = setup()
    localStorage.setItem('alarmToolSettings', JSON.stringify({ oscillators: [{ frequency: 100 }] }))
    await load.trigger('click')
    expect(store.oscillators[0].frequency).toBe(440)
  })
})
