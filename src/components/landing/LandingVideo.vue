<template>
  <section id="video" class="lp-section lp-video" aria-labelledby="lp-video-title">
    <div class="lp-wrap">
      <div class="lp-section__head">
        <h2 id="lp-video-title">{{ t('lp_video_title') }}</h2>
        <p>{{ t('lp_video_lead') }}</p>
      </div>
      <div class="lp-video__frame">
        <!-- Zwei-Klick-Lösung: YouTube wird erst nach dem Klick geladen -->
        <iframe
          v-if="playing"
          class="lp-video__player"
          :src="embedUrl"
          :title="VIDEO_TITLE"
          allow="
            accelerometer;
            autoplay;
            clipboard-write;
            encrypted-media;
            gyroscope;
            picture-in-picture;
            web-share;
          "
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
        <button v-else type="button" class="lp-video__poster" @click="playing = true">
          <img
            :src="`${base}video/alarmtool-tutorial-1280.webp`"
            :srcset="`${base}video/alarmtool-tutorial-640.webp 640w, ${base}video/alarmtool-tutorial-1280.webp 1280w`"
            sizes="(max-width: 900px) 100vw, 860px"
            width="1280"
            height="720"
            loading="lazy"
            decoding="async"
            alt=""
          />
          <span class="lp-video__play" aria-hidden="true"></span>
          <span class="lp-video__label">{{ t('lp_video_play') }}</span>
        </button>
      </div>
      <p class="lp-video__note">
        {{ t('lp_video_privacy') }}
        <a :href="WATCH_URL" target="_blank" rel="noopener noreferrer"
          >{{ t('lp_video_youtube')
          }}<span class="lp-sr-only"> ({{ t('lp_tool_link_aria') }})</span></a
        >
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { useI18n } from '@/i18n'

  const { t } = useI18n()

  /** Tutorial-Video auf dem KodiniTools-Kanal (https://youtu.be/Mb5xO_0wPFs). */
  const VIDEO_ID = 'Mb5xO_0wPFs'
  const VIDEO_TITLE = 'Alarmtool (Tutorial)'
  const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`

  const base = import.meta.env.BASE_URL
  // youtube-nocookie: keine YouTube-Cookies, bevor das Video abgespielt wird
  const embedUrl = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`
  const playing = ref(false)
</script>
