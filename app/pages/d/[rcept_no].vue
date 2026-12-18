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
          <strong><NuxtLink :to="`/stock/${d.stock_code}`">{{ d.corp_name }}</NuxtLink></strong>
          <span class="meta">{{ d.stock_code }} · {{ dateText }}</span>
        </div>
        <h1>{{ d.summary }}</h1>
      </header>

      <!-- 쉬운말이 나온 원문 숫자 그대로. 카드는 다른 섹션과 같고, 안의 표만 서류처럼 각지게 -->
      <section v-if="d.raw.length">
        <h2>공시 원문</h2>
        <table class="raw">
          <tbody>
            <tr
              v-for="[label, value] in d.raw"
              :key="label"
            >
              <th scope="row">
                {{ label }}
              </th>
              <td>{{ value }}</td>
            </tr>
          </tbody>
        </table>
      </section>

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
        <p class="report">
          {{ d.report_nm }}
        </p>
        <a
          class="dart"
          :href="d.url"
          target="_blank"
          rel="noopener"
        >DART에서 원문 보기</a>
      </section>

      <p class="sub">
        투자 추천이 아니라 정보 제공이에요. 투자 판단은 원문을 확인한 뒤 직접 해 주세요.
      </p>
    </template>
  </main>
</template>

<style scoped>
/* 원문 숫자 표: DART 서류처럼 각지고 칸이 나뉜 모양 */
.raw { width: 100%; border-collapse: collapse; font-size: 14px; }
.raw th, .raw td { padding: 10px 12px; border: 1px solid var(--line-strong); }
.raw th { width: 50%; text-align: left; font-weight: 400; color: var(--text-2); background: var(--cell); }
.raw td { text-align: right; color: var(--text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.report { margin: 0 0 14px; font-size: 15px; color: var(--text-2); }
.dart {
  display: block; text-align: center; padding: 14px; border-radius: var(--radius-s);
  background: var(--blue-bg); color: var(--blue); font-size: 15px; font-weight: 600; text-decoration: none;
}
.dart:hover { filter: brightness(0.97); }
</style>
