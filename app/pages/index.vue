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

useSeoMeta({ title: '공시 쉬운말', ogTitle: '공시 쉬운말' })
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
      >{{ d.report_nm }} 원문 보기 →</a>
      </article>
    </template>
  </main>
</template>
