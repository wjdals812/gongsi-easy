// 종목별 공시: DB에 이미 모인 것만. 종목별로 DART를 다시 묻지 않음

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code') ?? ''
  // 최근 상장 종목은 영문이 섞인 코드도 있다 (예: 0117P0)
  if (!/^[0-9A-Z]{6}$/.test(code)) throw createError({ statusCode: 400, message: '종목코드는 숫자·영문 대문자 6자리' })

  const rows = await (await db()).prepare(
    'SELECT * FROM disclosures WHERE stock_code = ? ORDER BY filed_at DESC, rcept_no DESC',
  ).all(code) as Saved[]
  return rows.map(toItem)
})
