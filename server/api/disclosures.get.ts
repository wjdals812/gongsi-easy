// DART 공시검색 → 상장사 + 대상 유형만 → 정형 데이터로 쉬운말 생성
// 10분 캐시: 같은 날짜를 여러 번 열어도 DART 호출은 10분에 한 번

interface DartListItem {
  corp_code: string
  corp_name: string
  stock_code: string
  corp_cls: string // Y 유가, K 코스닥, N 코넥스, E 기타
  report_nm: string
  rcept_no: string
  rcept_dt: string // YYYYMMDD
}

const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replaceAll('-', '')

export default defineCachedEventHandler(async (event) => {
  const date = String(getQuery(event).date ?? todayKst())
  if (!/^\d{8}$/.test(date)) throw createError({ statusCode: 400, message: 'date는 YYYYMMDD' })

  const all: DartListItem[] = []
  // ponytail: 하루 수백 건이라 페이지를 순차로 다 돈다. 기간 조회를 열면 병렬화 필요
  for (let page = 1; ; page++) {
    const res = await dartGet<DartListItem>('list', { bgn_de: date, end_de: date, page_no: page, page_count: 100 })
    if (!res) break
    all.push(...(res.list ?? []))
    if (page >= (res.total_page ?? 1)) break
  }

  const targets = all
    .filter(d => d.corp_cls === 'Y' || d.corp_cls === 'K')
    .map(d => ({ ...d, type: typeOf(d.report_nm) }))
    .filter((d): d is DartListItem & { type: string } => d.type !== null)

  // 정형 데이터 조회: 5건씩 병렬. 실패하면 기본 설명으로 대체
  const result = []
  for (let i = 0; i < targets.length; i += 5) {
    result.push(...await Promise.all(targets.slice(i, i + 5).map(async (d) => {
      const { api, doc } = TYPE_INFO[d.type]!
      // 정형 API 먼저, 없으면(정정 공시 등) 원문
      const row = await (api
        ? dartGet<DartRow>(api, { corp_code: d.corp_code, bgn_de: d.rcept_dt, end_de: d.rcept_dt })
            .then(r => r?.list?.find(x => x.rcept_no === d.rcept_no) ?? null)
        : Promise.resolve(null)
      ).then(r => r ?? (doc ? dartDoc(d.rcept_no, d.type) : null)).catch(() => null)
      return {
        type: d.type,
        rcept_no: d.rcept_no,
        rcept_dt: d.rcept_dt,
        corp_name: d.corp_name,
        stock_code: d.stock_code,
        report_nm: d.report_nm.replace(/\s+/g, ' ').trim(),
        url: `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${d.rcept_no}`,
        hasData: !!row,
        ...toEasy(d.type, row, d.report_nm),
      }
    })))
  }
  return result
}, { maxAge: 600, shouldBypassCache: () => import.meta.dev }) // 개발 중엔 코드 수정이 바로 보이게 캐시 우회
