// 공시 1건: 쉬운말 + 용어 풀이. DB에 없으면 404

export default defineEventHandler(async (event) => {
  const no = getRouterParam(event, 'rcept_no') ?? ''
  if (!/^\d{14}$/.test(no)) throw createError({ statusCode: 400, message: 'rcept_no는 숫자 14자리' })

  const r = await (await db()).prepare('SELECT * FROM disclosures WHERE rcept_no = ?').get(no) as Saved | undefined
  if (!r) throw createError({ statusCode: 404, message: '공시를 찾을 수 없어요' })

  const item = toItem(r)
  return {
    ...item,
    raw: rawOf(item.type, r.raw_json ? JSON.parse(r.raw_json) : null), // 원문 숫자 그대로 (쉬운말과 비교)
    terms: [...(TERMS[item.type] ?? []), ...(item.report_nm.includes('정정') ? [FIX_TERM] : [])],
  }
})
