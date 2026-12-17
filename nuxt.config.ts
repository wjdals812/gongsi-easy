export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },
  runtimeConfig: {
    // 서버 전용. 클라이언트로 절대 노출하지 않는다 (NUXT_DART_API_KEY 로 주입)
    dartApiKey: '',
  },
  nitro: {
    // 로컬: Node 내장 node:sqlite → .data/db.sqlite (배포 DB는 HANDOFF 5번에서 결정)
    experimental: { database: true, tasks: true },
    scheduledTasks: { '*/10 * * * *': ['collect'] }, // server/tasks/collect.ts
    database: { default: { connector: 'node-sqlite', options: { path: '.data/db.sqlite' } } },
  },
})
