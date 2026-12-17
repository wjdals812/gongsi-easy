// DART 공시검색 → 상장사 + 대상 유형만 → 정형 데이터·원문 조회 → DB 저장
// 이미 저장된 공시는 다시 조회하지 않는다

interface DartListItem {
  corp_code: string
  corp_name: string
  stock_code: string
  corp_cls: string // Y 유가, K 코스닥, N 코넥스, E 기타
  report_nm: string
  rcept_no: string
  rcept_dt: string // YYYYMMDD
}

/** date(YYYYMMDD)의 대상 공시 중 아직 없는 것을 저장. 새로 저장한 건수를 돌려준다 */
export async function collect(date: string) {
  const all: DartListItem[] = []
  // ponytail: 하루 수백 건이라 페이지를 순차로 다 돈다. 기간 조회를 열면 병렬화 필요
  for (let page = 1; ; page++) {
    const res = await dartGet<DartListItem>('list', { bgn_de: date, end_de: date, page_no: page, page_count: 100 })
    if (!res) break
    all.push(...(res.list ?? []))
    if (page >= (res.total_page ?? 1)) break
  }

  const d = await db()
  const have = new Set((await d.prepare('SELECT rcept_no FROM disclosures WHERE filed_at = ?').all(date) as { rcept_no: string }[]).map(r => r.rcept_no))
  const todo = all
    .filter(x => (x.corp_cls === 'Y' || x.corp_cls === 'K') && !have.has(x.rcept_no))
    .map(x => ({ ...x, type: typeOf(x.report_nm) }))
    .filter((x): x is DartListItem & { type: string } => x.type !== null)

  let saved = 0
  // 5건씩 병렬
  for (let i = 0; i < todo.length; i += 5) {
    await Promise.all(todo.slice(i, i + 5).map(async (x) => {
      const { api, doc } = TYPE_INFO[x.type]!
      let row: DartRow | null
      try {
        // 정형 API 먼저, 없으면(정정 공시 등) 원문
        row = (api && (await dartGet<DartRow>(api, { corp_code: x.corp_code, bgn_de: x.rcept_dt, end_de: x.rcept_dt }))?.list?.find(r => r.rcept_no === x.rcept_no))
          || (doc ? await dartDoc(x.rcept_no, x.type) : null)
      }
      catch (e) {
        // DART 오류는 저장하지 않는다: 저장하면 "값 없음"으로 굳어버림. 다음 수집 때 다시 시도
        console.warn(`[collect] ${x.rcept_no} 조회 실패, 다음에 재시도`, e)
        return
      }
      await d.prepare(`INSERT OR IGNORE INTO disclosures
        (rcept_no, corp_code, corp_name, stock_code, report_type, report_nm, filed_at, raw_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(x.rcept_no, x.corp_code, x.corp_name, x.stock_code, x.type, x.report_nm.replace(/\s+/g, ' ').trim(), x.rcept_dt, row ? JSON.stringify(row) : null)
      saved++
    }))
  }
  return saved
}
