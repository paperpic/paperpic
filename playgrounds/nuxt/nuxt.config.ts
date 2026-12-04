export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@paperpic/nuxt'],
  devtools: { enabled: false },
  telemetry: false,
  // The sample images and the logo are those of the docs site, so there is one copy of each
  dir: { public: '../../apps/docs/src/public' },
  app: {
    head: {
      title: 'PaperPic Nuxt playground',
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/logo-mark.svg' },
      ],
    },
  },
})
