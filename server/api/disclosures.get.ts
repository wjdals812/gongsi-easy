// 날짜별 공시: DB에서 읽고 쉬운말을 붙여 돌려준다
// 수집은 정기 작업(server/tasks/collect.ts)이 한다. 단 지난 날짜는 다 모을 때까지(collected_days) 열 때마다 이어서 수집,
// 오늘은 한 건도 없을 때만(정기 작업 첫 실행 전) 그 자리에서 수집
// 10분 캐시

export default defineCachedEventHandler(async (event) => {
  const date = String(getQuery(event).date ?? todayKst())
  if (!/^\d{8}$/.test(date)) throw createError({ statusCode: 400, message: 'date는 YYYYMMDD' })

  const read = async () => await (await db()).prepare('SELECT * FROM disclosures WHERE filed_at = ? ORDER BY rcept_no DESC').all(date) as Saved[]
  let rows = await read()
  if (date < todayKst() ? !(await isDone(date)) : !rows.length) {
    await collect(date).catch(e => console.error('[disclosures] 수집 실패', e))
    rows = await read()
  }
  return rows.map(toItem)
}, { maxAge: 600, shouldBypassCache: () => import.meta.dev }) // 개발 중엔 코드 수정이 바로 보이게 캐시 우회
