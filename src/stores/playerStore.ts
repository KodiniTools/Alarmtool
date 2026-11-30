import { defineStore } from 'pinia'
import { ref } from 'vue'

export const usePlayerStore = defineStore('player', () => {
  const isAlarmRunning = ref(false)
  const isPlaying = ref(false)
  const isPaused = ref(false)
  const currentTime = ref(0)
  const volume = ref(0.8)
  const isMuted = ref(false)
  // Loop on: the alarm repeats until stopped; off: it ends after one pattern pass
  const isLooping = ref(true)
  // Translation key of the preset currently driving playback, or null for a
  // hand-tuned ("custom") sound. Shown in the sticky player's status bar.
  const activePresetKey = ref<string | null>(null)

  return {
    isAlarmRunning,
    isPlaying,
    isPaused,
    currentTime,
    volume,
    isMuted,
    isLooping,
    activePresetKey,
  }
})
