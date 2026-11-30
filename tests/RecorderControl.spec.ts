// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const recorder = {
  startRecording: vi.fn(),
  finishRecording: vi.fn(),
  downloadUrl: ref(''),
  downloadFilename: ref(''),
  showDownload: ref(false),
  resetDownload: vi.fn(),
  recordedBlob: ref<Blob | null>(null),
}
vi.mock('@/composables/useRecorder', () => ({ useRecorder: () => recorder }))

const convertBlob = vi.fn()
const resetConversion = vi.fn()
vi.mock('@/composables/useFormatConverter', async () => {
  const { ref } = await import('vue')
  return {
    useFormatConverter: () => ({
      isConverting: ref(false),
      conversionProgress: ref(0),
      convertedUrl: ref(''),
      convertedFilename: ref(''),
      convertBlob,
      resetConversion,
    }),
  }
})

import RecorderControl from '@/components/RecorderControl.vue'
import { useAlarmStore } from '@/stores/alarmStore'

describe('RecorderControl', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    recorder.showDownload.value = false
    recorder.recordedBlob.value = null
  })

  it('zeigt die Umwandlung erst, wenn eine Aufnahme bereitsteht', async () => {
    const w = mount(RecorderControl)
    expect(w.find('.convert-section').exists()).toBe(false)
    recorder.showDownload.value = true
    await nextTick()
    expect(w.find('.convert-section').exists()).toBe(true)
  })

  it('wandelt mit der Kanalwahl der Aufnahme um, nicht mit einer späteren Auswahl (B13)', async () => {
    const store = useAlarmStore()
    store.isAlarmRunning = true
    const w = mount(RecorderControl)
    const channels = w
      .findAll('select')
      .find((sel) => sel.findAll('option').some((o) => o.element.value === 'stereo'))!
    await channels.setValue('stereo')
    await w
      .findAll('button')
      .find((b) => b.text().includes('Aufnahme starten'))!
      .trigger('click')
    expect(recorder.startRecording).toHaveBeenCalledWith(60000, expect.anything(), false)

    recorder.showDownload.value = true
    recorder.recordedBlob.value = new Blob(['x'], { type: 'audio/webm' })
    recorder.downloadFilename.value = 'alarm.webm'
    await channels.setValue('mono')
    await w.findAll('.convert-actions button')[0].trigger('click')
    expect(convertBlob).toHaveBeenCalledWith(
      recorder.recordedBlob.value,
      'mp3',
      'alarm.webm',
      false
    )
  })

  it('wandelt die Aufnahme mit Dateiname und Mono-Einstellung um', async () => {
    recorder.showDownload.value = true
    recorder.recordedBlob.value = new Blob(['x'], { type: 'audio/webm' })
    recorder.downloadFilename.value = 'alarm.webm'
    const w = mount(RecorderControl)
    await w.findAll('.convert-actions button')[0].trigger('click')
    expect(convertBlob).toHaveBeenCalledWith(recorder.recordedBlob.value, 'mp3', 'alarm.webm', true)
  })

  it('verwirft beim Verwerfen auch die Umwandlung', async () => {
    recorder.showDownload.value = true
    const w = mount(RecorderControl)
    const dismiss = w.findAll('.recorder-actions button').find((b) => b.classes('btn-danger'))
    await dismiss!.trigger('click')
    expect(resetConversion).toHaveBeenCalled()
    expect(recorder.resetDownload).toHaveBeenCalled()
  })

  it('behält die Aufnahme nach dem Download, damit sie noch umgewandelt werden kann (B4)', async () => {
    recorder.showDownload.value = true
    recorder.downloadUrl.value = 'blob:x'
    const w = mount(RecorderControl)
    const download = w.findAll('.recorder-actions a').find((a) => a.attributes('href') === 'blob:x')
    await download!.trigger('click')
    await new Promise((r) => setTimeout(r, 150))
    expect(recorder.resetDownload).not.toHaveBeenCalled()
    expect(w.find('.convert-section').exists()).toBe(true)
  })

  it('zeigt „Aufnahme beenden“ während der Aufnahme und beendet sie damit (B5)', async () => {
    const w = mount(RecorderControl)
    const store = useAlarmStore()
    expect(w.findAll('button').some((b) => b.text().includes('Aufnahme beenden'))).toBe(false)
    store.isAlarmRunning = true
    store.isRecording = true
    await nextTick()
    const stop = w.findAll('button').find((b) => b.text().includes('Aufnahme beenden'))
    await stop!.trigger('click')
    expect(recorder.finishRecording).toHaveBeenCalledTimes(1)
  })

  it('beendet die Aufnahme, wenn der Alarm gestoppt wird (B5)', async () => {
    mount(RecorderControl)
    const store = useAlarmStore()
    store.isAlarmRunning = true
    store.isRecording = true
    await nextTick()
    store.isAlarmRunning = false
    await nextTick()
    expect(recorder.finishRecording).toHaveBeenCalledTimes(1)
  })
})
