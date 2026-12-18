<script setup lang="ts">
useHead({
  htmlAttrs: { lang: 'ko' },
  // 검색엔진 사이트 소유 확인 (구글 서치 콘솔, 네이버 서치어드바이저). 지우면 확인이 풀린다
  meta: [
    { name: 'google-site-verification', content: 'E7_RIFzFKoduJ5tV4KgwFHGuRalOCWNl7UtcizrKDR4' },
    { name: 'naver-site-verification', content: 'b7e2f6b84099d1f143bacff0ef9de1facf97c276' },
  ],
  // Cloudflare Web Analytics (쿠키 없음). 대시보드 → 웹 분석에서 방문 수 확인
  script: [{ type: 'module', src: 'https://static.cloudflareinsights.com/beacon.min.js', 'data-cf-beacon': '{"token": "bf0c5eea7f524a339dc8f778f34cd24b"}' }],
  link: [{ rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css' }],
})
// 검색·링크 미리보기 기본값. 화면마다 useSeoMeta로 덮어쓴다
useSeoMeta({
  description: '어려운 기업 공시를 쉬운 말로 풀어 드려요. 유상증자, 자기주식, 전환사채 등 DART 공시를 숫자 그대로 짧게.',
  ogSiteName: '공시 쉬운말',
  ogLocale: 'ko_KR',
  ogType: 'website',
  twitterCard: 'summary',
})
</script>

<template>
  <NuxtPage />
</template>

<style>
/* 공통 디자인 값. 화면에서는 색·둥글기를 직접 적지 말고 이 변수를 쓴다 */
:root {
  --bg: #f2f4f6;        /* 바탕 회색 */
  --card: #fff;         /* 카드·섹션 */
  --text: #191f28;      /* 제목·본문 */
  --text-2: #4e5968;    /* 보조 글 */
  --text-3: #8b95a1;    /* 날짜·안내 */
  --line: #e5e8eb;      /* 구분선 */
  --line-strong: #d1d6db; /* 서류 표 칸 선 (상세 화면 공시 원문) */
  --cell: #f9fafb;      /* 서류 표 항목 칸 */
  --blue: #3182f6;      /* 강조 (선택·링크) */
  --blue-bg: #e8f3ff;   /* 강조 옅은 바탕 (유형 배지) */
  --warn: #b25e09;
  --warn-bg: #fff6e5;
  --radius: 20px;       /* 카드 */
  --radius-s: 12px;     /* 입력·안내 */
}

* { box-sizing: border-box; }
body {
  margin: 0; background: var(--bg); color: var(--text);
  font-family: 'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
  line-height: 1.6; letter-spacing: -0.01em;
  word-break: keep-all; overflow-wrap: anywhere;
  -webkit-font-smoothing: antialiased;
}
main { max-width: 600px; margin: 0 auto; padding: 32px 20px 80px; }
h1 { margin: 0; font-size: 26px; font-weight: 700; line-height: 1.35; letter-spacing: -0.03em; text-wrap: balance; }
.sub { margin: 6px 0 20px; color: var(--text-3); font-size: 14px; }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; border-radius: 6px; }

input[type=date] {
  font: inherit; font-size: 15px; font-weight: 600; color: var(--text);
  padding: 10px 14px; border: 0; border-radius: var(--radius-s); background: var(--card);
}

/* 유형 고르기: 모바일에서 옆으로 밀기 */
nav { display: flex; gap: 8px; margin: 20px -20px 16px; padding: 0 20px; overflow-x: auto; scrollbar-width: none; }
nav::-webkit-scrollbar { display: none; }
nav button {
  flex: none; font: inherit; font-size: 14px; font-weight: 600; color: var(--text-2);
  padding: 8px 14px; border: 0; border-radius: 999px; background: var(--card); cursor: pointer;
}
nav button[aria-pressed=true] { background: var(--blue); color: #fff; }

.msg { color: var(--text-3); text-align: center; padding: 56px 0; }

/* 공시 카드 */
article { background: var(--card); border-radius: var(--radius); padding: 20px 22px; margin-bottom: 12px; }
.head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 14px; color: var(--text-2); }
.head strong { font-weight: 600; }
.badge { font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 6px; background: var(--blue-bg); color: var(--blue); white-space: nowrap; }
.summary { margin: 10px 0 8px; font-size: 18px; font-weight: 700; line-height: 1.45; letter-spacing: -0.02em; text-wrap: pretty; } /* 끝말만 다음 줄로 떨어지지 않게 */
.summary a, .head a { text-decoration: none; }
.summary a:hover, .head a:hover { text-decoration: underline; }
ul { margin: 0 0 12px; padding-left: 18px; color: var(--text-2); font-size: 15px; }
li + li { margin-top: 4px; }
li::marker { color: var(--text-3); }
a.src { font-size: 13px; color: var(--text-3); text-decoration: none; }
a.src:hover { color: var(--blue); }

/* 상세 */
.back { display: inline-block; margin-bottom: 20px; font-size: 15px; font-weight: 600; color: var(--text-2); text-decoration: none; }
.back:hover { color: var(--text); }
.meta { font-size: 13px; color: var(--text-3); text-decoration: none; }
.detail h1 { margin: 12px 0 8px; font-size: 24px; }
section { background: var(--card); border-radius: var(--radius); padding: 22px; margin: 12px 0; }
section h2 { margin: 0 0 12px; font-size: 17px; font-weight: 700; }
section ul { margin: 0; }
dl { margin: 0; font-size: 15px; }
dt { font-weight: 600; }
dd { margin: 2px 0 14px; color: var(--text-2); }
dd:last-child { margin-bottom: 0; }
.note { font-size: 14px; color: var(--warn); background: var(--warn-bg); border-radius: var(--radius-s); padding: 12px 14px; }
</style>
