<template>
  <div>
    <h2>{{ t('presets_title') }}</h2>
    <p class="presets-intro">{{ t('presets_intro') }}</p>

    <!-- Active preset and reset to defaults (always offered) -->
    <div class="preset-active-banner">
      <div class="preset-active-info">
        <i :class="activePreset ? 'fas fa-check-circle' : 'fas fa-circle-info'"></i>
        <span v-if="activePreset"
          >{{ t('preset_active_label') }}: <strong>{{ getActivePresetName() }}</strong></span
        >
        <span v-else>{{ t('preset_none_label') }}</span>
      </div>
      <UiButton class="preset-reset-btn" :title="t('preset_reset_title')" @click="resetToDefaults">
        <i class="fas fa-undo"></i> {{ t('preset_reset') }}
      </UiButton>
    </div>

    <div class="presets-grid">
      <div
        v-for="preset in presets"
        :key="preset.id"
        class="preset-card"
        :class="{ 'preset-active': activePreset === preset.id }"
      >
        <div class="preset-icon">
          <i :class="preset.icon"></i>
        </div>
        <div class="preset-info">
          <h3 class="preset-name">{{ t(preset.nameKey) }}</h3>
          <p class="preset-description">{{ t(preset.descKey) }}</p>
          <div class="preset-tags">
            <span v-for="tag in preset.tags" :key="tag" class="preset-tag">
              {{ t(tag) }}
            </span>
          </div>

          <!-- Play via the sticky player; edit / record jump to the matching tab -->
          <div class="preset-play">
            <button
              class="preset-play-btn"
              :class="{ active: activePreset === preset.id && store.isPlaying }"
              :title="t('preset_play')"
              :aria-label="t('preset_play')"
              @click="playPreset(preset)"
            >
              <i class="fas fa-play" aria-hidden="true"></i>
              <span>{{ t('preset_play') }}</span>
            </button>
            <button
              class="preset-play-btn"
              :title="t('preset_edit_title')"
              @click="editPreset(preset)"
            >
              <i class="fas fa-pen" aria-hidden="true"></i>
              <span>{{ t('preset_edit') }}</span>
            </button>
            <button
              class="preset-play-btn"
              :title="t('preset_record_title')"
              @click="recordPreset(preset)"
            >
              <i class="fas fa-microphone" aria-hidden="true"></i>
              <span>{{ t('preset_record') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { useAlarmStore } from '@/stores/alarmStore'
  import { useAudioContext } from '@/composables/useAudioContext'
  import { useOscillators } from '@/composables/useOscillators'
  import { useToast } from '@/composables/useToast'
  import { usePlayer } from '@/composables/usePlayer'
  import { useUndoRedo } from '@/composables/useUndoRedo'
  import { useI18n } from '@/i18n'
  import { UiButton } from '@/components/ui'
  import { PRESETS as presets } from '@/data/presets'
  import {
    DEFAULT_ENABLED_COUNT,
    DEFAULT_FILTER,
    DEFAULT_OSCILLATOR,
    normalizeOscSettings,
    type OscParams,
    type SoundSettings,
  } from '@/lib/oscillatorDefaults'

  type Preset = (typeof presets)[number]

  const emit = defineEmits<{
    /** Ask the app shell to switch to another tab. */
    navigate: [tab: 'oscillators' | 'recording']
  }>()

  const store = useAlarmStore()
  const { updateFilter } = useAudioContext()
  const { parsePattern } = useOscillators()
  const { restartAlarm, stopAlarm } = usePlayer()
  const toast = useToast()
  const { withHistory } = useUndoRedo()
  const { t } = useI18n()

  const activePreset = ref<string | null>(null)

  // Load the preset and (re)start the sticky player so it takes over playback.
  function playPreset(preset: Preset) {
    withHistory({ labelKey: 'history_preset', detailKey: preset.nameKey }, () => loadPreset(preset))
    restartAlarm()

    // Tell the sticky player which preset is sounding (startAlarm resets this
    // to "custom", so set it afterwards).
    store.activePresetKey = preset.nameKey

    // Apply the preset's filter to the live node explicitly: on a freshly
    // created audio context the filter node defaults to allpass and ignores
    // the stored filter type, so re-apply it after the context exists.
    if (preset.data.globalFilter) {
      updateFilter(preset.data.globalFilter)
    }
  }

  // Load the preset into the oscillators and open the editor. A running alarm
  // is restarted with the new sound (same as "Play"), otherwise nothing plays.
  function editPreset(preset: Preset) {
    if (store.isPlaying) {
      playPreset(preset)
    } else {
      withHistory({ labelKey: 'history_preset', detailKey: preset.nameKey }, () =>
        loadPreset(preset)
      )
    }
    emit('navigate', 'oscillators')
  }

  // Recording needs a running alarm: play the preset, then open the recorder,
  // where the user picks duration and format and starts the recording.
  function recordPreset(preset: Preset) {
    playPreset(preset)
    emit('navigate', 'recording')
  }

  function getActivePresetName() {
    const preset = presets.find((p) => p.id === activePreset.value)
    return preset ? t(preset.nameKey) : ''
  }

  function resetToDefaults() {
    // Stop the sticky player if it is running
    if (store.isPlaying) {
      stopAlarm()
    }

    withHistory({ labelKey: 'preset_reset' }, () => {
      // Reset filter to none
      updateFilter({ ...DEFAULT_FILTER })

      // Reset all oscillators to defaults, first ones enabled
      store.oscillators.forEach((_, index) => {
        store.updateOscillator(index, {
          enabled: index < DEFAULT_ENABLED_COUNT,
          ...DEFAULT_OSCILLATOR,
        })
        parsePattern(index)
      })
    })

    toast.info(activePreset.value ? 'toast_preset_reset' : 'toast_defaults_reset')
    activePreset.value = null
  }

  function isDefaultOsc(oscSettings: Partial<OscParams>) {
    return (
      oscSettings.frequency === DEFAULT_OSCILLATOR.frequency &&
      oscSettings.volume === DEFAULT_OSCILLATOR.volume &&
      oscSettings.waveType === DEFAULT_OSCILLATOR.waveType &&
      oscSettings.pattern === DEFAULT_OSCILLATOR.pattern
    )
  }

  function loadPreset(preset: Preset) {
    try {
      const settings: SoundSettings = preset.data

      if (settings.globalFilter) {
        updateFilter(settings.globalFilter)
      }

      if (settings.oscillators && settings.oscillators.length === store.oscillators.length) {
        settings.oscillators.forEach((oscSettings, index) => {
          store.updateOscillator(index, {
            enabled: !isDefaultOsc(oscSettings),
            ...normalizeOscSettings(oscSettings),
          })
          parsePattern(index)
        })
      }

      activePreset.value = preset.id
      toast.success('toast_preset_loaded')
    } catch (error) {
      console.error('Error loading preset:', error)
      toast.error('toast_preset_load_error')
    }
  }
</script>
