export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },
  runtimeConfig: {
    // 서버 전용. 클라이언트로 절대 노출하지 않는다 (NUXT_DART_API_KEY 로 주입)
    dartApiKey: '',
  },
})
