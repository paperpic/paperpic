export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@paperpic/nuxt'],
  // Nuxt would otherwise ask whether to share telemetry before it starts, and StackBlitz would wait for the answer
  telemetry: false,
  app: {
    head: {
      title: 'PaperPic starter',
      htmlAttrs: { lang: 'en' },
    },
  },
})
