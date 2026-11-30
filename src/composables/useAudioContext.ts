import { useAlarmStore } from '@/stores/alarmStore'
import { createReverbImpulse } from './useReverbImpulse'
import type { FilterSettings } from '@/lib/oscillatorDefaults'

// The UI's 'none' maps to a pass-through allpass node.
function toNodeFilterType(type: string | undefined): BiquadFilterType {
  return !type || type === 'none' ? 'allpass' : (type as BiquadFilterType)
}

export function useAudioContext() {
  const store = useAlarmStore()

  function initAudioContext() {
    if (!store.audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext!
      store.audioCtx = new AudioContextCtor()

      // Master Gain Node
      store.masterGainNode = store.audioCtx.createGain()
      store.masterGainNode.gain.value = store.volume

      // Setup Filter and Effects
      setupGlobalFilter()
      setupEffects()

      // Final output node (tap point for recorder, after all effects)
      store.finalOutputNode = store.audioCtx.createGain()
      store.finalOutputNode.gain.value = 1.0

      // Dry path: Master -> Filter -> FinalOutput -> Destination, so the tone
      // starts without delay. Echo and reverb run in parallel and are mixed in
      // by the "Hall" amount: Filter -> Delay (-> Reverb) -> Wet gain -> FinalOutput.
      // (setupGlobalFilter/setupEffects have just created these nodes)
      store.masterGainNode
        .connect(store.filterNode!)
        .connect(store.finalOutputNode)
        .connect(store.audioCtx.destination)
      store
        .filterNode!.connect(store.delayNode!)
        .connect(store.effectsOut!)
        .connect(store.wetGainNode!)
        .connect(store.finalOutputNode)
    }

    if (store.audioCtx.state === 'suspended') {
      store.audioCtx.resume()
    }
  }

  function setupGlobalFilter() {
    if (!store.audioCtx) return

    store.filterNode = store.audioCtx.createBiquadFilter()
    store.filterNode.type = toNodeFilterType(store.filterSettings.type)
    store.filterNode.frequency.setValueAtTime(
      store.filterSettings.frequency,
      store.audioCtx.currentTime
    )
    store.filterNode.Q.setValueAtTime(store.filterSettings.Q, store.audioCtx.currentTime)
  }

  function setupEffects() {
    if (!store.audioCtx) return

    // Delay
    store.delayNode = store.audioCtx.createDelay()
    store.delayNode.delayTime.value = 0.3

    const feedbackGain = store.audioCtx.createGain()
    feedbackGain.gain.value = 0.5
    store.delayNode.connect(feedbackGain).connect(store.delayNode)

    // Reverb (Convolver)
    store.convolverNode = store.audioCtx.createConvolver()
    loadReverbImpulseResponse()

    store.reverbGain = store.audioCtx.createGain()
    store.reverbGain.gain.value = 0.5

    store.delayNode.connect(store.convolverNode)
    store.convolverNode.connect(store.reverbGain)

    store.effectsOut = store.reverbGain

    // Share of echo and reverb in the output (0 = dry)
    store.wetGainNode = store.audioCtx.createGain()
    store.wetGainNode.gain.value = store.filterSettings.reverb
  }

  function loadReverbImpulseResponse() {
    if (!store.audioCtx || !store.convolverNode) return

    const impulse = createReverbImpulse(store.audioCtx)
    if (impulse) {
      store.convolverNode.buffer = impulse
    }
  }

  // Always stores the settings; applies them to the live node when one exists
  // (a context created later picks them up in setupGlobalFilter).
  function updateFilter(settings: Partial<FilterSettings>) {
    store.updateFilterSettings(settings)
    if (!store.filterNode || !store.audioCtx) return

    const { type, frequency, Q, reverb } = settings
    const now = store.audioCtx.currentTime

    if (type !== undefined) {
      store.filterNode.type = toNodeFilterType(type)
    }

    if (frequency !== undefined) {
      store.filterNode.frequency.setValueAtTime(frequency, now)
    }

    if (Q !== undefined) {
      store.filterNode.Q.setValueAtTime(Q, now)
    }

    if (reverb !== undefined) {
      store.wetGainNode?.gain.setValueAtTime(reverb, now)
    }
  }

  function closeAudioContext() {
    if (store.audioCtx) {
      store.audioCtx.close().catch(() => {})
      store.audioCtx = null
      store.masterGainNode = null
      store.filterNode = null
      store.delayNode = null
      store.convolverNode = null
      store.reverbGain = null
      store.effectsOut = null
      store.wetGainNode = null
      store.finalOutputNode = null
    }
  }

  return {
    initAudioContext,
    updateFilter,
    closeAudioContext,
  }
}
