// 날짜별 공시: DB에서 읽고 쉬운말을 붙여 돌려준다
// 10분 캐시: 같은 날짜를 여러 번 열어도 DART 호출은 10분에 한 번

const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replaceAll('-', '')

export default defineCachedEventHandler(async (event) => {
  const date = String(getQuery(event).date ?? todayKst())
  if (!/^\d{8}$/.test(date)) throw createError({ statusCode: 400, message: 'date는 YYYYMMDD' })

  // ponytail: 정기 수집(HANDOFF 2번) 전까지는 요청 때 수집. 정기 수집을 붙이면 이 줄 삭제
  // DART가 실패해도 이미 저장된 공시는 보여준다
  await collect(date).catch(e => console.error('[disclosures] 수집 실패', e))

  const rows = await (await db()).prepare('SELECT * FROM disclosures WHERE filed_at = ? ORDER BY rcept_no DESC').all(date) as Saved[]
  return rows.map((r) => {
    const raw = r.raw_json ? JSON.parse(r.raw_json) as DartRow : null
    return {
      type: r.report_type,
      rcept_no: r.rcept_no,
      rcept_dt: r.filed_at,
      corp_name: r.corp_name,
      stock_code: r.stock_code,
      report_nm: r.report_nm,
      url: `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${r.rcept_no}`,
      hasData: !!raw,
      ...toEasy(r.report_type, raw, r.report_nm),
    }
  })
}, { maxAge: 600, shouldBypassCache: () => import.meta.dev }) // 개발 중엔 코드 수정이 바로 보이게 캐시 우회
