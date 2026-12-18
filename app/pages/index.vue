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

// 종목 검색: 입력이 멈추고 0.2초 뒤에 찾는다
const q = ref('')
const query = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(q, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => { query.value = v.trim() }, 200)
})
const { data: found, status: findStatus } = useFetch('/api/search', {
  query: { q: query }, server: false, immediate: false, default: () => [],
})
// 검색어와 겹치는 부분: [앞, 겹친 글자, 뒤]. 겹치지 않으면 겹친 글자가 ''
const hl = (s: string) => {
  const i = s.toLowerCase().indexOf(query.value.toLowerCase())
  return i < 0 ? [s, '', ''] : [s.slice(0, i), s.slice(i, i + query.value.length), s.slice(i + query.value.length)]
}
const goFirst = () => found.value[0] && navigateTo(`/stock/${found.value[0].stock_code}`)

useSeoMeta({ title: '공시 쉬운말', ogTitle: '공시 쉬운말' })
</script>

<template>
  <main>
    <header>
      <h1>공시 쉬운말</h1>
      <p class="sub">
        어려운 공시를 쉬운 말로. 투자 추천이 아니라 정보 제공이에요.
      </p>
      <form
        role="search"
        @submit.prevent="goFirst"
      >
        <input
          v-model="q"
          type="search"
          placeholder="회사 이름이나 종목코드로 찾기"
          aria-label="종목 검색"
          enterkeyhint="search"
        >
      </form>
      <template v-if="query">
        <ul
          v-if="found.length"
          class="found"
        >
          <li
            v-for="f in found"
            :key="f.stock_code"
          >
            <NuxtLink :to="`/stock/${f.stock_code}`">
              <strong>{{ hl(f.corp_name)[0] }}<mark>{{ hl(f.corp_name)[1] }}</mark>{{ hl(f.corp_name)[2] }}</strong>
              <span>{{ hl(f.stock_code)[0] }}<mark>{{ hl(f.stock_code)[1] }}</mark>{{ hl(f.stock_code)[2] }} · 공시 {{ f.count }}건</span>
            </NuxtLink>
          </li>
        </ul>
        <p
          v-else-if="findStatus === 'success'"
          class="found-none"
        >
          아직 모인 공시가 없어요. 공시가 나오면 여기서 찾을 수 있어요.
        </p>
      </template>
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

    <!-- v-else: 날짜를 바꿔 불러오는 동안 이전 날짜 목록이 남아 보이지 않게 -->
    <template v-else>
      <article
        v-for="d in list"
        :key="d.rcept_no"
      >
        <div class="head">
          <span class="badge">{{ d.type }}</span>
          <strong><NuxtLink :to="`/stock/${d.stock_code}`">{{ d.corp_name }}</NuxtLink></strong>
        </div>
        <p class="summary">
          <NuxtLink :to="`/d/${d.rcept_no}`">
            {{ d.summary }}
          </NuxtLink>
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
          class="src"
          :href="d.url"
          target="_blank"
          rel="noopener"
        >{{ d.report_nm }} 원문 보기</a>
      </article>
    </template>
  </main>
</template>

<style scoped>
input[type=search] {
  width: 100%; margin-bottom: 12px; font: inherit; font-size: 16px; color: var(--text); /* 16px 미만이면 iOS가 확대함 */
  padding: 12px 16px; border: 0; border-radius: var(--radius-s); background: var(--card);
}
input[type=search]::placeholder { color: var(--text-3); }
.found { list-style: none; margin: 0 0 12px; padding: 6px; background: var(--card); border-radius: var(--radius-s); }
.found li + li { margin-top: 0; }
.found a { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 10px 12px; border-radius: 8px; text-decoration: none; color: var(--text); }
.found a:hover { background: var(--bg); }
.found strong { font-weight: 600; }
.found span { font-size: 13px; color: var(--text-3); white-space: nowrap; }
.found mark { background: none; color: var(--blue); }
.found-none { margin: 0 0 12px; font-size: 14px; color: var(--text-3); }
</style>
