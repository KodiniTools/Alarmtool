import { ref } from 'vue'
import { useAlarmStore } from '@/stores/alarmStore'
import { useAudioContext } from './useAudioContext'
import { useOscillators } from './useOscillators'
import { useToast } from './useToast'
import { getOscRuntime, clearAllOscRuntime } from './useOscillatorRuntime'
import { formatTime } from '@/lib/formatTime'
import { alarmCycleMs, cycleEnded } from '@/lib/oscillatorPreview'
import { isTypingTarget } from '@/lib/typingTarget'

const TIMER_INTERVAL_MS = 100
const AUDIO_CONTEXT_CLOSE_DELAY_MS = 2000

// Shared across every usePlayer() instance (sticky player, keyboard shortcuts,
// presets) so playback bookkeeping stays consistent no matter which component
// drives the transport.
const playbackTimer = ref<ReturnType<typeof setInterval> | null>(null)
const closeTimer = ref<ReturnType<typeof setTimeout> | null>(null)

export function usePlayer() {
  const store = useAlarmStore()
  const { initAudioContext, closeAudioContext } = useAudioContext()
  const { createOscillators, runOscPattern, stopOscillators } = useOscillators()
  const toast = useToast()

  // Sets the master gain immediately (no-op before the audio context exists).
  function setMasterGain(value: number) {
    if (store.masterGainNode && store.audioCtx) {
      store.masterGainNode.gain.setValueAtTime(value, store.audioCtx.currentTime)
    }
  }

  // Gain matching the user's volume/mute setting.
  function audibleGain() {
    return store.isMuted ? 0 : store.volume
  }

  function startAlarm() {
    if (store.isPlaying) return

    // Cancel a pending context close scheduled by a recent stop, so a quick
    // restart isn't torn down mid-playback.
    if (closeTimer.value) {
      clearTimeout(closeTimer.value)
      closeTimer.value = null
    }

    try {
      store.isPlaying = true
      store.isPaused = false
      store.isAlarmRunning = true
      store.currentTime = 0
      // Default to a custom sound; playing a preset overrides this right after.
      store.activePresetKey = null

      // Initialize audio context
      initAudioContext()

      // Set volume
      setMasterGain(audibleGain())

      // Create and start oscillators
      createOscillators()

      // Start patterns
      store.oscillators.forEach((_, index) => {
        runOscPattern(index)
      })

      // Start playback timer
      startPlaybackTimer()

      toast.success('toast_alarm_started')
    } catch {
      toast.error('toast_alarm_start_error')
      store.isPlaying = false
      store.isAlarmRunning = false
    }
  }

  function pauseAlarm() {
    if (!store.isPlaying || store.isPaused) return

    store.isPaused = true

    // Pause audio by reducing gain
    setMasterGain(0)

    // Pause timer
    if (playbackTimer.value) {
      clearInterval(playbackTimer.value)
      playbackTimer.value = null
    }

    toast.info('toast_alarm_paused')
  }

  function resumeAlarm() {
    if (!store.isPlaying || !store.isPaused) return

    store.isPaused = false

    // Resume audio by restoring gain
    setMasterGain(audibleGain())

    // Resume timer
    startPlaybackTimer()

    toast.info('toast_alarm_resumed')
  }

  function stopAlarm() {
    if (!store.isPlaying) return

    store.isPlaying = false
    store.isPaused = false
    store.isAlarmRunning = false
    store.currentTime = 0

    // Stop timer
    if (playbackTimer.value) {
      clearInterval(playbackTimer.value)
      playbackTimer.value = null
    }

    // Stop oscillators
    stopOscillators()

    // Close audio context after delay (allow release envelopes to finish).
    // Tracked so a quick restart (e.g. playing a preset) can cancel it.
    if (closeTimer.value) clearTimeout(closeTimer.value)
    closeTimer.value = setTimeout(() => {
      closeAudioContext()
      closeTimer.value = null
    }, AUDIO_CONTEXT_CLOSE_DELAY_MS)

    toast.info('toast_alarm_stopped')
  }

  // (Re)start playback with the current oscillator/filter config. When the
  // player is already running (e.g. switching presets) the oscillators are
  // swapped in place without tearing down the audio context, avoiding the
  // delayed cleanups that a full stop/start would leave running.
  function restartAlarm() {
    if (!store.isPlaying) {
      startAlarm()
      return
    }

    // Hard-stop the current oscillators immediately: no release tail and no
    // delayed runtime cleanup that would later wipe the nodes we recreate.
    store.oscillators.forEach((_osc, index) => {
      const rt = getOscRuntime(index)
      if (!rt) return
      if (rt.patternTimeoutId) clearTimeout(rt.patternTimeoutId)
      try {
        rt.osc?.stop()
        rt.osc?.disconnect()
        rt.gainNode?.disconnect()
        rt.panNode?.disconnect()
      } catch {
        // ignore — node already stopped/disconnected
      }
    })
    clearAllOscRuntime()

    store.currentTime = 0
    store.isPaused = false

    // Restore master gain in case we were paused (gain ramped to 0).
    setMasterGain(audibleGain())

    createOscillators()
    store.oscillators.forEach((_osc, index) => runOscPattern(index))
    startPlaybackTimer()
  }

  function startPlaybackTimer() {
    if (playbackTimer.value) {
      clearInterval(playbackTimer.value)
    }

    playbackTimer.value = setInterval(() => {
      if (store.isPlaying && !store.isPaused) {
        const prev = store.currentTime
        store.currentTime += TIMER_INTERVAL_MS

        // Without loop the alarm ends after one pass of its longest pattern.
        // A running recording keeps it playing for the chosen duration.
        if (
          !store.isLooping &&
          !store.isRecording &&
          cycleEnded(prev, store.currentTime, alarmCycleMs(store.oscillators))
        ) {
          stopAlarm()
        }
      }
    }, TIMER_INTERVAL_MS)
  }

  function updateVolume(value: number) {
    store.volume = value

    if (store.isPlaying && !store.isPaused && !store.isMuted) {
      setMasterGain(value)
    }
  }

  function toggleMute() {
    store.isMuted = !store.isMuted

    if (store.isPlaying && !store.isPaused) {
      setMasterGain(audibleGain())
    }

    toast.info(store.isMuted ? 'toast_mute_on' : 'toast_mute_off')
  }

  function toggleLoop() {
    store.isLooping = !store.isLooping
    toast.info(store.isLooping ? 'toast_loop_on' : 'toast_loop_off')
  }

  // Keyboard shortcuts
  function handleKeyboard(event: KeyboardEvent) {
    // Only if the key press is not going into an input (also inside shadow roots, e.g. the chat widget)
    if (isTypingTarget(event)) return

    switch (event.code) {
      case 'Space':
        event.preventDefault()
        if (store.isPlaying && !store.isPaused) {
          pauseAlarm()
        } else {
          store.isPaused ? resumeAlarm() : startAlarm()
        }
        break
      case 'Escape':
        event.preventDefault()
        stopAlarm()
        break
      case 'KeyM':
        event.preventDefault()
        toggleMute()
        break
      case 'KeyL':
        event.preventDefault()
        toggleLoop()
        break
    }
  }

  return {
    startAlarm,
    restartAlarm,
    pauseAlarm,
    resumeAlarm,
    stopAlarm,
    updateVolume,
    toggleMute,
    toggleLoop,
    formatTime,
    handleKeyboard,
  }
}
