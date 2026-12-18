<script setup lang="ts">
const route = useRoute()
const code = computed(() => String(route.params.code))
const type = ref('전체')

const { data, status, error } = await useFetch(() => `/api/stock/${code.value}`)

const name = computed(() => data.value?.[0]?.corp_name ?? '')
const types = computed(() => ['전체', ...new Set((data.value ?? []).map(d => d.type))])
const list = computed(() => (data.value ?? []).filter(d => type.value === '전체' || d.type === type.value))
watch(code, () => { type.value = '전체' })

const dateText = (d: string) => d.replace(/(\d{4})(\d{2})(\d{2})/, '$1.$2.$3')

const title = computed(() => (name.value ? `${name.value} 공시 — 공시 쉬운말` : '공시 쉬운말'))
const desc = computed(() => name.value ? `${name.value}(${code.value})의 공시를 쉬운 말로 모았어요. 최근: ${data.value?.[0]?.summary}` : undefined)
useSeoMeta({
  title, ogTitle: title, description: desc, ogDescription: desc,
  robots: () => (error.value || !data.value?.length ? 'noindex' : undefined), // 공시 없는 종목은 빈 페이지
})
</script>

<template>
  <main>
    <NuxtLink
      to="/"
      class="back"
    >
      ← 공시 목록
    </NuxtLink>

    <header>
      <h1>{{ name || '종목 공시' }}</h1>
      <p class="sub">
        {{ code }} · 지금까지 모은 공시예요. 투자 추천이 아니라 정보 제공이에요.
      </p>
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
      {{ error.statusCode === 400 ? '종목코드가 올바르지 않아요.' : '불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }}
    </p>
    <p
      v-else-if="!list.length"
      class="msg"
    >
      이 종목의 공시가 아직 없어요.
    </p>

    <!-- v-else: 다른 종목으로 옮겨 불러오는 동안 이전 종목 목록이 남아 보이지 않게 -->
    <template v-else>
      <article
        v-for="d in list"
        :key="d.rcept_no"
      >
        <!-- 회사명은 화면 제목에 있으니 카드에는 날짜만 -->
        <div class="head">
          <span class="badge">{{ d.type }}</span>
          <span>{{ dateText(d.rcept_dt) }}</span>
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
