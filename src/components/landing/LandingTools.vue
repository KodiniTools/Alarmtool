<template>
  <section id="kodinitools" class="lp-section lp-section--tools" aria-labelledby="lp-tools-title">
    <div class="lp-wrap">
      <div class="lp-section__head">
        <h2 id="lp-tools-title">{{ t('lp_tools_title') }}</h2>
        <p>{{ t('lp_tools_lead') }}</p>
      </div>
      <ul class="lp-features lp-tools">
        <li v-for="tool in TOOLS" :key="tool.key" class="lp-feature lp-tool">
          <h3>{{ t(`lp_tool_${tool.key}_title`) }}</h3>
          <p>{{ t(`lp_tool_${tool.key}_desc`) }}</p>
          <a
            class="lp-tool__link"
            :href="localizedUrl(tool.url, store.currentLang)"
            target="_blank"
            rel="noopener"
          >
            {{ t('lp_tool_link') }}
            <span class="lp-sr-only">
              {{ t(`lp_tool_${tool.key}_title`) }}, {{ t('lp_tool_link_aria') }}
            </span>
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { useI18n } from '@/i18n'
  import { useAlarmStore } from '@/stores/alarmStore'
  import { localizedUrl } from '@/utils/localeSeo'

  const { t } = useI18n()
  const store = useAlarmStore()

  /** Ergänzende KodiniTools für die Aufnahme; alle Seiten verstehen ?lang=en. */
  const TOOLS = [
    { key: 'normalizer', url: 'https://kodinitools.com/audionormalisierer/' },
    { key: 'cutter', url: 'https://kodinitools.com/audio-cutter/' },
    { key: 'converter', url: 'https://kodinitools.com/audiokonverter/' },
  ] as const
</script>
