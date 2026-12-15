<template>
  <section id="funktionen" class="lp-section">
    <div class="lp-wrap">
      <div class="lp-section__head">
        <h2>{{ t('lp_features_title') }}</h2>
        <p>{{ t('lp_features_lead') }}</p>
      </div>
      <ul class="lp-features">
        <li v-for="key in FEATURES" :key="key" class="lp-feature">
          <h3>{{ t(`lp_feat_${key}_title`) }}</h3>
          <p>{{ t(`lp_feat_${key}_desc`) }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { useI18n } from '@/i18n'

  const { t } = useI18n()

  const FEATURES = ['osc', 'env', 'filter', 'rec', 'presets', 'history'] as const
</script>
