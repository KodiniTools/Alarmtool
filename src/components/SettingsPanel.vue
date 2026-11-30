<template>
  <div class="settings-menu">
    <div
      v-for="group in groups"
      :key="group.labelKey"
      class="settings-menu-group"
      role="group"
      :aria-label="t(group.labelKey)"
    >
      <span class="settings-menu-label">{{ t(group.labelKey) }}</span>
      <button
        v-for="item in group.items"
        :key="item.nameKey"
        type="button"
        class="settings-menu-item"
        @click="item.run"
      >
        <span class="settings-menu-icon"><i :class="item.icon" aria-hidden="true"></i></span>
        <span class="settings-menu-text">
          <span class="settings-menu-name">{{ t(item.nameKey) }}</span>
          <span class="settings-menu-desc">{{ t(item.descKey) }}</span>
        </span>
      </button>
    </div>
    <input
      ref="importInput"
      type="file"
      accept=".json,application/json"
      class="settings-import-input"
      tabindex="-1"
      aria-hidden="true"
      @change="importSettings"
    />
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { useAlarmStore } from '@/stores/alarmStore'
  import { useAudioContext } from '@/composables/useAudioContext'
  import { useOscillators } from '@/composables/useOscillators'
  import { useToast } from '@/composables/useToast'
  import { useUndoRedo } from '@/composables/useUndoRedo'
  import { usePlayer } from '@/composables/usePlayer'
  import { useI18n } from '@/i18n'
  import { pickOscParams, type SoundSettings } from '@/lib/oscillatorDefaults'
  import { sanitizeSoundSettings, type ValidSoundSettings } from '@/lib/soundSettings'

  const store = useAlarmStore()
  const { updateFilter } = useAudioContext()
  const { parsePattern, updateOscillatorParameter } = useOscillators()
  const { restartAlarm } = usePlayer()
  const toast = useToast()
  const { withHistory } = useUndoRedo()
  const importInput = ref<HTMLInputElement | null>(null)

  const { t } = useI18n()

  function triggerImport() {
    importInput.value?.click()
  }

  const groups = [
    {
      labelKey: 'settings_group_local',
      items: [
        {
          nameKey: 'settings_save',
          descKey: 'settings_save_desc',
          icon: 'fas fa-save',
          run: saveSettings,
        },
        {
          nameKey: 'settings_load',
          descKey: 'settings_load_desc',
          icon: 'fas fa-folder-open',
          run: loadSettings,
        },
      ],
    },
    {
      labelKey: 'settings_group_file',
      items: [
        {
          nameKey: 'settings_export',
          descKey: 'settings_export_desc',
          icon: 'fas fa-file-export',
          run: exportSettings,
        },
        {
          nameKey: 'settings_import',
          descKey: 'settings_import_desc',
          icon: 'fas fa-file-import',
          run: triggerImport,
        },
      ],
    },
  ]

  function buildSnapshot(): SoundSettings {
    return {
      globalFilter: {
        type: store.filterSettings.type,
        frequency: store.filterSettings.frequency,
        Q: store.filterSettings.Q,
        reverb: store.filterSettings.reverb,
      },
      // Ein/Aus-Zustand mitspeichern, damit der Klang beim Laden gleich bleibt
      oscillators: store.oscillators.map((osc) => ({
        ...pickOscParams(osc),
        enabled: osc.enabled,
      })),
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem('alarmToolSettings', JSON.stringify(buildSnapshot()))
      toast.success('toast_settings_saved')
    } catch {
      toast.error('toast_settings_save_error')
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem('alarmToolSettings')
      if (!raw) {
        toast.info('toast_settings_none')
        return
      }
      const settings = sanitizeSoundSettings(JSON.parse(raw))
      if (!settings) {
        toast.error('toast_settings_load_error')
        return
      }
      withHistory({ labelKey: 'settings_load' }, () => applySettings(settings))
      toast.success('toast_settings_loaded')
    } catch {
      toast.error('toast_settings_load_error')
    }
  }

  function exportSettings() {
    try {
      const blob = new Blob([JSON.stringify(buildSnapshot(), null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'alarmToolSettings.json'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('toast_settings_exported')
    } catch {
      toast.error('toast_settings_export_error')
    }
  }

  function importSettings(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const settings = sanitizeSoundSettings(JSON.parse(e.target!.result as string))
        if (!settings) {
          toast.error('toast_settings_import_error')
          return
        }
        withHistory({ labelKey: 'settings_import' }, () => applySettings(settings))
        toast.success('toast_settings_imported')
      } catch {
        toast.error('toast_settings_import_error')
      }
    }
    reader.readAsText(file)
    input.value = ''
  }

  /** Übernimmt geprüfte Einstellungen; ein laufender Alarm spielt danach den neuen Klang. */
  function applySettings(settings: ValidSoundSettings) {
    updateFilter(settings.globalFilter)
    settings.oscillators.forEach(({ enabled, ...params }, i) => {
      store.updateOscillator(i, params)
      parsePattern(i)
      // Ältere Dateien ohne Ein/Aus-Zustand lassen die aktuelle Auswahl stehen
      if (typeof enabled === 'boolean') updateOscillatorParameter(i, 'enabled', enabled)
    })
    if (store.isPlaying) {
      // Laufende Oszillatoren mit den neuen Werten neu aufbauen (Frequenz, Welle, Pan)
      restartAlarm()
      store.activePresetKey = null
    }
  }
</script>
