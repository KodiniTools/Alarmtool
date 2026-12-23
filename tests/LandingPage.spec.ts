// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import LandingPage from '@/views/LandingPage.vue'
import { createAppRouter } from '@/router'
import { useAlarmStore } from '@/stores/alarmStore'
import { OSCILLATOR_COUNT } from '@/lib/oscillatorDefaults'
import { PRESETS } from '@/data/presets'

async function mountLanding() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())
  await router.push('/')
  const wrapper = mount(LandingPage, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('LandingPage', () => {
  beforeEach(() => {
    localStorage.clear()
    // jsdom hat kein Canvas; der Visualizer zeichnet dann einfach nicht
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })

  it('zeigt Überschrift, Hero-Bild und alle Abschnitte ohne rohe Schlüssel', async () => {
    const { wrapper } = await mountLanding()
    expect(wrapper.find('h1').text()).toContain('12 Oszillatoren')
    expect(wrapper.find('.lp-visual[role="img"]').attributes('aria-label')).toMatch(/Oszillator/)
    expect(wrapper.findAll('#funktionen .lp-feature')).toHaveLength(6)
    expect(wrapper.findAll('#kodinitools .lp-tool')).toHaveLength(3)
    expect(wrapper.findAll('.lp-step')).toHaveLength(3)
    expect(wrapper.text()).not.toMatch(/\blp_[a-z0-9_]+/)
  })

  it('zeigt vier aktive und einen ausgeschalteten Oszillator plus Summe und den Visualizer', async () => {
    const { wrapper } = await mountLanding()
    const visual = wrapper.find('.lp-visual')
    expect(visual.attributes('data-theme')).toBe('dark')
    expect(wrapper.findAll('.lp-osc:not(.lp-osc--mix):not(.lp-osc--more)')).toHaveLength(5)
    expect(wrapper.findAll('.lp-osc--off')).toHaveLength(1)
    expect(wrapper.find('.lp-osc--mix').exists()).toBe(true)
    expect(visual.find('canvas.lp-visual__scope').exists()).toBe(true)
  })

  it('leitet die Fakten aus der Konfiguration ab', async () => {
    const { wrapper } = await mountLanding()
    const values = wrapper.findAll('.lp-fact dt').map((dt) => dt.text())
    expect(values).toEqual([String(OSCILLATOR_COUNT), '6', String(PRESETS.length), '0'])
  })

  it('lädt das Tutorial-Video erst nach dem Klick über youtube-nocookie', async () => {
    const { wrapper } = await mountLanding()
    const section = wrapper.find('#video')
    expect(section.exists()).toBe(true)
    // Reihenfolge: direkt nach den Funktionen, vor den Schritten
    const ids = wrapper.findAll('section').map((s) => s.attributes('id') ?? s.classes().join(' '))
    expect(ids.indexOf('video')).toBe(ids.indexOf('funktionen') + 1)
    expect(section.find('iframe').exists()).toBe(false)
    const poster = section.find('button.lp-video__poster')
    expect(poster.text()).toBe('Video abspielen')
    expect(poster.find('img').attributes('src')).toBe(
      '/alarmtool/video/alarmtool-tutorial-1280.webp'
    )
    await poster.trigger('click')
    const src = section.find('iframe').attributes('src')
    expect(src).toBe('https://www.youtube-nocookie.com/embed/Mb5xO_0wPFs?autoplay=1&rel=0')
    expect(section.find('iframe').attributes('title')).toBeTruthy()
    const link = section.find('.lp-video__note a')
    expect(link.attributes('href')).toBe('https://www.youtube.com/watch?v=Mb5xO_0wPFs')
    expect(link.attributes('rel')).toContain('noopener')
  })

  it('zeigt die vier Praxis-FAQs als aufklappbare Fragen', async () => {
    const { wrapper } = await mountLanding()
    const items = wrapper.findAll('#faq details.faq-item')
    expect(items).toHaveLength(4)
    for (const item of items) {
      expect(item.find('summary').text().length).toBeGreaterThan(10)
      expect(item.find('.faq-answer').text().length).toBeGreaterThan(40)
    }
    expect(wrapper.find('#faq').text()).not.toMatch(/\blp_faq_/)
  })

  it('verlinkt Normalizer, Schneider und Konverter, im Englischen mit ?lang=en', async () => {
    const { wrapper } = await mountLanding()
    const hrefs = () => wrapper.findAll('#kodinitools a').map((a) => a.attributes('href'))
    expect(hrefs()).toEqual([
      'https://kodinitools.com/audionormalisierer/',
      'https://kodinitools.com/audio-cutter/',
      'https://kodinitools.com/audiokonverter/',
    ])
    for (const a of wrapper.findAll('#kodinitools a')) {
      expect(a.attributes('target')).toBe('_blank')
      expect(a.attributes('rel')).toContain('noopener')
    }
    useAlarmStore().setLanguage('en')
    await flushPromises()
    expect(hrefs().every((h) => h?.endsWith('/?lang=en'))).toBe(true)
  })

  it('verwendet keine Icon-Schrift und keine Emojis', async () => {
    const { wrapper } = await mountLanding()
    expect(wrapper.findAll('i')).toHaveLength(0)
    expect(wrapper.html()).not.toMatch(/\bfa-|\bfas\b/)
    expect(wrapper.text()).not.toMatch(/\p{Extended_Pictographic}/u)
  })

  it('führt mit dem Start-Button zur App', async () => {
    const { wrapper, router } = await mountLanding()
    const cta = wrapper.find('a.btn-primary')
    expect(cta.attributes('href')).toBe('/app/')
    await cta.trigger('click')
    // Die App-Seite wird lazy geladen
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('app'), { timeout: 5000 })
  })

  it('wechselt die Sprache mit dem Store', async () => {
    const { wrapper } = await mountLanding()
    useAlarmStore().setLanguage('en')
    await flushPromises()
    expect(wrapper.find('h1').text()).toContain('up to 12 oscillators')
    expect(wrapper.find('a.btn-primary').text()).toContain('Create alarm sound')
  })
})
