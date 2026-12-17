<script setup lang="ts">
const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)

const day = ref(todayKst()) // YYYY-MM-DD (input[type=date] 형식)
const type = ref('전체')

const { data, status, error } = await useFetch('/api/disclosures', {
  query: { date: computed(() => day.value.replaceAll('-', '')) },
})

const types = computed(() => ['전체', ...new Set((data.value ?? []).map(d => d.type))])
const list = computed(() => (data.value ?? []).filter(d => type.value === '전체' || d.type === type.value))
watch(day, () => { type.value = '전체' })

useHead({ title: '공시 쉬운말', htmlAttrs: { lang: 'ko' } })
</script>

<template>
  <main>
    <header>
      <h1>공시 쉬운말</h1>
      <p class="sub">
        어려운 공시를 쉬운 말로. 투자 추천이 아니라 정보 제공이에요.
      </p>
      <input
        v-model="day"
        type="date"
        :max="todayKst()"
        aria-label="날짜"
      >
    </header>

    <nav
      v-if="types.length > 1"
      aria-label="유형"
    >
      <button
        v-for="t in types"
        :key="t"
        :aria-pressed="type === t"
        @click="type = t"
      >
        {{ t }}
      </button>
    </nav>

    <p
      v-if="status === 'pending'"
      class="msg"
    >
      불러오는 중…
    </p>
    <p
      v-else-if="error"
      class="msg"
    >
      불러오지 못했어요. 잠시 후 다시 시도해 주세요.
    </p>
    <p
      v-else-if="!list.length"
      class="msg"
    >
      이 날짜에는 해당 공시가 없어요.
    </p>

    <article
      v-for="d in list"
      :key="d.rcept_no"
    >
      <div class="head">
        <span class="badge">{{ d.type }}</span>
        <strong>{{ d.corp_name }}</strong>
      </div>
      <p class="summary">
        {{ d.summary }}
      </p>
      <ul v-if="d.points.length">
        <li
          v-for="p in d.points"
          :key="p"
        >
          {{ p }}
        </li>
      </ul>
      <a
        :href="d.url"
        target="_blank"
        rel="noopener"
      >{{ d.report_nm }} 원문 보기 →</a>
    </article>
  </main>
</template>

<style>
* { box-sizing: border-box; }
body { margin: 0; background: #f4f5f7; color: #1d2330; font-family: system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; line-height: 1.55; }
main { max-width: 640px; margin: 0 auto; padding: 24px 16px 64px; }
h1 { margin: 0; font-size: 24px; }
.sub { margin: 4px 0 16px; color: #6b7280; font-size: 14px; }
input[type=date] { font: inherit; padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; }
nav { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0; }
nav button { font: inherit; font-size: 14px; padding: 6px 12px; border: 1px solid #d1d5db; border-radius: 999px; background: #fff; cursor: pointer; }
nav button[aria-pressed=true] { background: #1d2330; color: #fff; border-color: #1d2330; }
.msg { color: #6b7280; text-align: center; padding: 40px 0; }
article { background: #fff; border-radius: 12px; padding: 16px; margin-bottom: 12px; }
.head { display: flex; align-items: center; gap: 8px; }
.badge { font-size: 12px; padding: 2px 8px; border-radius: 6px; background: #eef0ff; color: #4747d1; white-space: nowrap; }
.summary { margin: 10px 0 6px; font-size: 17px; font-weight: 600; }
ul { margin: 0 0 10px; padding-left: 18px; color: #374151; font-size: 14px; }
li + li { margin-top: 2px; }
article a { font-size: 13px; color: #6b7280; text-decoration: none; word-break: keep-all; }
article a:hover { text-decoration: underline; }
</style>
