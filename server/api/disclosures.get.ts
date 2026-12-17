// 날짜별 공시: DB에서 읽고 쉬운말을 붙여 돌려준다
// 수집은 정기 작업(server/tasks/collect.ts)이 한다. 단, 한 건도 없는 날짜(지난 날짜 처음 열람)는 그 자리에서 수집
// 10분 캐시

const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replaceAll('-', '')

export default defineCachedEventHandler(async (event) => {
  const date = String(getQuery(event).date ?? todayKst())
  if (!/^\d{8}$/.test(date)) throw createError({ statusCode: 400, message: 'date는 YYYYMMDD' })

  const read = async () => await (await db()).prepare('SELECT * FROM disclosures WHERE filed_at = ? ORDER BY rcept_no DESC').all(date) as Saved[]
  let rows = await read()
  if (!rows.length) {
    // ponytail: 대상 공시가 0건인 날(주말 등)은 열 때마다 DART를 다시 묻는다. 캐시 10분이 막아줌
    await collect(date).catch(e => console.error('[disclosures] 수집 실패', e))
    rows = await read()
  }
  return rows.map(toItem)
}, { maxAge: 600, shouldBypassCache: () => import.meta.dev }) // 개발 중엔 코드 수정이 바로 보이게 캐시 우회
