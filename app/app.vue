<script setup lang="ts">
useHead({ htmlAttrs: { lang: 'ko' } })
</script>

<template>
  <NuxtPage />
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
.head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.badge { font-size: 12px; padding: 2px 8px; border-radius: 6px; background: #eef0ff; color: #4747d1; white-space: nowrap; }
.summary { margin: 10px 0 6px; font-size: 17px; font-weight: 600; }
.summary a, .head a { color: inherit; text-decoration: none; }
.summary a:hover, .head a:hover { text-decoration: underline; }
ul { margin: 0 0 10px; padding-left: 18px; color: #374151; font-size: 14px; }
li + li { margin-top: 2px; }
a.src { font-size: 13px; color: #6b7280; text-decoration: none; word-break: keep-all; }
a.src:hover { text-decoration: underline; }

/* 상세 */
.back { display: inline-block; margin-bottom: 16px; font-size: 14px; color: #6b7280; text-decoration: none; }
.back:hover { color: #1d2330; }
.meta { font-size: 13px; color: #6b7280; }
.detail h1 { margin: 12px 0 8px; font-size: 22px; line-height: 1.45; }
section { background: #fff; border-radius: 12px; padding: 16px; margin: 12px 0; }
section h2 { margin: 0 0 10px; font-size: 15px; color: #6b7280; }
section ul { margin: 0; font-size: 15px; }
dl { margin: 0; font-size: 14px; }
dt { font-weight: 600; }
dd { margin: 2px 0 12px; color: #374151; }
dd:last-child { margin-bottom: 0; }
.note { font-size: 14px; color: #92400e; background: #fffbeb; border-radius: 8px; padding: 10px 12px; }
</style>
