<template>
  <section id="faq" class="lp-section lp-section--band" aria-labelledby="lp-faq-title">
    <div class="lp-wrap">
      <div class="lp-section__head">
        <h2 id="lp-faq-title">{{ t('lp_faq_title') }}</h2>
        <p>{{ t('lp_faq_lead') }}</p>
      </div>
      <!-- Aufklapp-Stil aus components/faq.css (wie die FAQ im Tool) -->
      <div class="lp-faq">
        <details v-for="key in QUESTIONS" :key="key" class="faq-item">
          <summary class="faq-question">
            <span>{{ t(`lp_faq_${key}_q`) }}</span>
            <span class="lp-faq__marker" aria-hidden="true"></span>
          </summary>
          <p class="faq-answer">{{ t(`lp_faq_${key}_a`) }}</p>
        </details>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { useI18n } from '@/i18n'

  const { t } = useI18n()

  /** Praxisfragen der Landingpage; die ausführliche FAQ steht im Tool (FAQSection.vue). */
  const QUESTIONS = ['rec', 'phone', 'freq', 'save'] as const
</script>
