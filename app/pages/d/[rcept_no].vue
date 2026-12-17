<script setup lang="ts">
const route = useRoute()
const { data: d, error } = await useFetch(`/api/disclosures/${route.params.rcept_no}`)

// "20261216" → "2026.12.16"
const dateText = computed(() => d.value?.rcept_dt.replace(/(\d{4})(\d{2})(\d{2})/, '$1.$2.$3'))

// 검색 결과·링크 미리보기: "회사명 유형" 제목 + 쉬운말 요약
const title = computed(() => (d.value ? `${d.value.corp_name} ${d.value.type} — 공시 쉬운말` : '공시 쉬운말'))
const desc = computed(() => d.value && [d.value.summary, ...d.value.points].join(' '))
useSeoMeta({
  title, ogTitle: title, description: desc, ogDescription: desc, ogType: 'article',
  robots: () => (error.value ? 'noindex' : undefined),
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

    <p
      v-if="error"
      class="msg"
    >
      {{ error.statusCode === 404 ? '이 공시를 찾을 수 없어요.' : '불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }}
    </p>

    <template v-else-if="d">
      <header class="detail">
        <div class="head">
          <span class="badge">{{ d.type }}</span>
          <strong>{{ d.corp_name }}</strong>
          <NuxtLink
            class="meta"
            :to="`/stock/${d.stock_code}`"
          >{{ d.stock_code }}</NuxtLink>
          <span class="meta">· {{ dateText }}</span>
        </div>
        <h1>{{ d.summary }}</h1>
      </header>

      <section v-if="d.points.length">
        <h2>핵심 내용</h2>
        <ul>
          <li
            v-for="p in d.points"
            :key="p"
          >
            {{ p }}
          </li>
        </ul>
      </section>
      <p
        v-if="!d.hasData"
        class="note"
      >
        원문에서 숫자를 읽지 못해 기본 설명만 보여드려요. 자세한 내용은 원문을 확인해 주세요.
      </p>

      <section v-if="d.terms.length">
        <h2>용어 풀이</h2>
        <dl>
          <template
            v-for="[term, desc] in d.terms"
            :key="term"
          >
            <dt>{{ term }}</dt>
            <dd>{{ desc }}</dd>
          </template>
        </dl>
      </section>

      <section>
        <h2>원문</h2>
        <a
          class="src"
          :href="d.url"
          target="_blank"
          rel="noopener"
        >{{ d.report_nm }} — DART에서 보기 →</a>
      </section>

      <p class="sub">
        투자 추천이 아니라 정보 제공이에요. 투자 판단은 원문을 확인한 뒤 직접 해 주세요.
      </p>
    </template>
  </main>
</template>
