export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },
  // ponytail: nuxt 4.5.2 + pages 사용 시 운영 빌드가 unctx 를 external/내장 두 방식으로 불러 실패(EXTERNAL_MODULES_CANNOT_BE_TRANSFORMED_TO_MODULES).
  // 서버 번들에서 external 로 통일하면 Nitro가 다시 묶어준다. Nuxt 업데이트 후 이 줄 빼고 nuxt build 해 보기
  vite: { $server: { build: { rollupOptions: { external: [/[\\/]unctx[\\/]dist[\\/]/] } } } },
  runtimeConfig: {
    // 서버 전용. 클라이언트로 절대 노출하지 않는다 (NUXT_DART_API_KEY 로 주입)
    dartApiKey: '',
  },
  nitro: {
    // 로컬: Node 내장 node:sqlite → .data/db.sqlite (배포 DB는 HANDOFF 5번에서 결정)
    experimental: { database: true, tasks: true },
    scheduledTasks: { '*/10 * * * *': ['collect'] }, // server/tasks/collect.ts. 바꾸면 wrangler.jsonc 의 crons 도
    database: { default: { connector: 'node-sqlite', options: { path: '.data/db.sqlite' } } },
  },
  // 배포(nuxt build): Cloudflare Workers + D1. 설정은 wrangler.jsonc
  $production: {
    nitro: {
      preset: 'cloudflare-module',
      cloudflare: { deployConfig: true, nodeCompat: true },
      database: { default: { connector: 'cloudflare-d1', options: { bindingName: 'DB' } } },
    },
  },
})
