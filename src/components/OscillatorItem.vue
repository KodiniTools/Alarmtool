<template>
  <div class="osc-editor" :class="{ 'osc-editor--disabled': !settings.enabled }">
    <!-- Editor header -->
    <div class="osc-editor-header">
      <div class="osc-editor-title-row">
        <UiSwitch
          :model-value="settings.enabled"
          :label="settings.enabled ? t('osc_disable') : t('osc_enable')"
          :title="settings.enabled ? t('osc_disable') : t('osc_enable')"
          @update:model-value="updateParameter('enabled', $event)"
        />
        <h3 class="osc-editor-title">
          {{ t('osc_title_prefix') }} {{ oscillatorId + 1 }}
          <span class="osc-editor-wave-badge" :class="`osc-wave-chip--${settings.waveType}`">
            {{ WAVE_ABBR[settings.waveType] ?? settings.waveType }}
          </span>
        </h3>
      </div>
      <div class="osc-editor-actions">
        <UiButton size="sm" :title="t('osc_copy')" @click="copySettings">
          <i class="fas fa-copy"></i>
          <span class="osc-action-label">{{ t('osc_copy') }}</span>
        </UiButton>
        <UiButton
          size="sm"
          :title="t('osc_paste')"
          :disabled="!store.oscClipboard"
          @click="pasteSettings"
        >
          <i class="fas fa-paste"></i>
          <span class="osc-action-label">{{ t('osc_paste') }}</span>
        </UiButton>
      </div>
    </div>

    <!-- Waveform selector -->
    <div class="osc-editor-section">
      <div class="osc-section-label">
        <i class="fas fa-wave-square"></i>
        <span>{{ t('osc_waveform') }}</span>
      </div>
      <div class="osc-wave-selector" :class="{ 'controls-disabled': !settings.enabled }">
        <button
          v-for="wave in WAVE_TYPES"
          :key="wave.value"
          class="osc-wave-btn"
          :class="{ 'osc-wave-btn--active': settings.waveType === wave.value }"
          :disabled="!settings.enabled"
          :title="t(wave.labelKey)"
          @click="updateParameter('waveType', wave.value)"
        >
          <svg
            class="osc-wave-icon"
            viewBox="0 0 40 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path :d="wave.svgPath" />
          </svg>
          <span>{{ t(wave.labelKey) }}</span>
        </button>
      </div>
    </div>

    <!-- Main parameters: 2-column grid -->
    <div class="osc-editor-section" :class="{ 'controls-disabled': !settings.enabled }">
      <div class="osc-section-label">
        <i class="fas fa-sliders"></i>
        <span>{{ t('osc_section_basics') }}</span>
      </div>
      <div class="osc-params-grid">
        <SliderField
          :model-value="settings.frequency"
          :label="t('osc_frequency')"
          :min="50"
          :max="2000"
          :step="1"
          :disabled="!settings.enabled"
          @update:model-value="updateParameter('frequency', $event)"
          @change="updateParameter('frequency', $event)"
        />
        <SliderField
          :model-value="settings.volume"
          :label="t('osc_volume')"
          :min="0"
          :max="1"
          :step="0.01"
          :disabled="!settings.enabled"
          @update:model-value="updateParameter('volume', $event)"
          @change="updateParameter('volume', $event)"
        />
        <SliderField
          :model-value="settings.pan"
          :label="t('osc_pan')"
          :min="-1"
          :max="1"
          :step="0.01"
          :disabled="!settings.enabled"
          @update:model-value="updateParameter('pan', $event)"
          @change="updateParameter('pan', $event)"
        />
      </div>
    </div>

    <!-- ADSR & Pattern — collapsible -->
    <div class="osc-editor-section">
      <button class="osc-adsr-toggle" :disabled="!settings.enabled" @click="showAdsr = !showAdsr">
        <i class="fas" :class="showAdsr ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
        {{ t('osc_adsr_section') }}
      </button>

      <div
        v-show="showAdsr"
        class="osc-adsr-body"
        :class="{ 'controls-disabled': !settings.enabled }"
      >
        <div class="osc-params-grid">
          <SliderField
            :model-value="settings.attack"
            :label="t('osc_attack')"
            :min="0"
            :max="2000"
            :step="10"
            :disabled="!settings.enabled"
            @update:model-value="updateParameter('attack', $event)"
            @change="updateParameter('attack', $event)"
          />
          <SliderField
            :model-value="settings.decay"
            :label="t('osc_decay')"
            :min="0"
            :max="2000"
            :step="10"
            :disabled="!settings.enabled"
            @update:model-value="updateParameter('decay', $event)"
            @change="updateParameter('decay', $event)"
          />
          <SliderField
            :model-value="settings.sustain"
            :label="t('osc_sustain')"
            :min="0"
            :max="1"
            :step="0.01"
            :disabled="!settings.enabled"
            @update:model-value="updateParameter('sustain', $event)"
            @change="updateParameter('sustain', $event)"
          />
          <SliderField
            :model-value="settings.release"
            :label="t('osc_release')"
            :min="0"
            :max="2000"
            :step="10"
            :disabled="!settings.enabled"
            @update:model-value="updateParameter('release', $event)"
            @change="updateParameter('release', $event)"
          />
        </div>

        <div class="param-container">
          <label class="form-label">{{ t('osc_pattern') }}</label>
          <input
            :value="settings.pattern"
            type="text"
            class="form-control"
            :disabled="!settings.enabled"
            placeholder="500, 200, 300, 100"
            @input="updateParameter('pattern', ($event.target as HTMLInputElement).value)"
            @change="updateParameter('pattern', ($event.target as HTMLInputElement).value)"
          />
          <div class="form-text">{{ t('osc_pattern_help') }}</div>
          <div v-if="patternInvalid" class="form-text osc-pattern-invalid" role="alert">
            <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
            {{ t('osc_pattern_invalid') }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, watch, type PropType } from 'vue'
  import { useAlarmStore } from '@/stores/alarmStore'
  import { useOscillators } from '@/composables/useOscillators'
  import { useUndoRedo } from '@/composables/useUndoRedo'
  import { useToast } from '@/composables/useToast'
  import { useI18n } from '@/i18n'
  import { SliderField, UiButton, UiSwitch } from '@/components/ui'
  import { WAVE_TYPES, WAVE_ABBR } from '@/lib/waveforms'
  import { OSC_PARAMS, pickOscParams } from '@/lib/oscillatorDefaults'
  import { isValidPattern } from '@/lib/oscillatorPreview'
  import type { Oscillator } from '@/stores/oscillatorStore'

  type EditableParam = Exclude<keyof Oscillator, 'id'>

  const props = defineProps({
    oscillatorId: { type: Number, required: true },
    oscillator: { type: Object as PropType<Oscillator>, required: true },
  })

  const store = useAlarmStore()
  const { updateOscillatorParameter, parsePattern } = useOscillators()
  const { withHistory } = useUndoRedo()
  const toast = useToast()
  const { t } = useI18n()

  const showAdsr = ref(false)
  const settings = ref<Oscillator>({ ...props.oscillator })
  // Ungültige Muster ersetzt die Wiedergabe durch 1500,300 — darauf hinweisen
  const patternInvalid = computed(() => !isValidPattern(settings.value.pattern))

  watch(
    () => props.oscillator,
    (newOsc) => {
      settings.value = { ...newOsc }
    },
    { deep: true }
  )

  function updateParameter<K extends EditableParam>(param: K, value: Oscillator[K]) {
    settings.value[param] = value
    updateOscillatorParameter(props.oscillatorId, param, value)
  }

  function copySettings() {
    store.oscClipboard = pickOscParams(settings.value)
    toast.success('toast_osc_copied')
  }

  function pasteSettings() {
    const clipboard = store.oscClipboard
    if (!clipboard) return
    withHistory({ labelKey: 'osc_paste', oscId: props.oscillatorId }, () => {
      OSC_PARAMS.forEach((param) => {
        updateOscillatorParameter(props.oscillatorId, param, clipboard[param])
      })
      parsePattern(props.oscillatorId)
    })
    toast.success('toast_osc_pasted')
  }
</script>
