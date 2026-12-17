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

// Cloudflare 무료 플랜은 실행 1번에 외부 호출 50번까지. 여유를 두고 45번
// ponytail: 호출 상한이 고정값. 유료 플랜(1만 번)으로 올리면 이 값만 키우면 됨
export const CALL_BUDGET = 45

// 대상 유형은 모두 주요사항보고(B) 또는 거래소공시(I)에 있다 (2026-12 실측: 전체 조회와 대상 건수 동일)
const LIST_TYPES = ['B', 'I']

export const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replaceAll('-', '')

/** 지난 날짜를 빠짐없이 다 모았는지 */
export async function isDone(date: string) {
  return !!(await (await db()).prepare('SELECT 1 FROM collected_days WHERE filed_at = ?').get(date))
}

/**
 * date(YYYYMMDD)의 대상 공시 중 아직 없는 것을 저장. 호출 상한(budget)을 넘지 않게 일부만 하고 나머지는 다음 실행에 넘긴다.
 * calls: 쓴 외부 호출 수, left: 못 하고 남긴 건수
 */
export async function collect(date: string, budget = CALL_BUDGET) {
  let calls = 0
  const all: DartListItem[] = []
  for (const pblntf_ty of LIST_TYPES) {
    for (let page = 1; ; page++) {
      calls++
      const res = await dartGet<DartListItem>('list', { bgn_de: date, end_de: date, pblntf_ty, page_no: page, page_count: 100 })
      if (!res) break
      all.push(...(res.list ?? []))
      if (page >= (res.total_page ?? 1)) break
    }
  }

  const d = await db()
  const have = new Set((await d.prepare('SELECT rcept_no FROM disclosures WHERE filed_at = ?').all(date) as { rcept_no: string }[]).map(r => r.rcept_no))
  const todo = all
    .filter(x => (x.corp_cls === 'Y' || x.corp_cls === 'K') && !have.has(x.rcept_no))
    .map(x => ({ ...x, type: typeOf(x.report_nm) }))
    .filter((x): x is DartListItem & { type: string } => x.type !== null)

  // 상한 안에서 할 만큼만: 정형 API 유형은 최대 2번(API + 원문), 원문 유형은 1번
  const cost = (x: { type: string }) => (TYPE_INFO[x.type]!.api ? 2 : 1)
  const now: typeof todo = []
  let reserved = calls
  for (const x of todo) {
    if (reserved + cost(x) > budget) break
    reserved += cost(x)
    now.push(x)
  }

  let saved = 0
  let failed = 0
  // 5건씩 병렬
  for (let i = 0; i < now.length; i += 5) {
    await Promise.all(now.slice(i, i + 5).map(async (x) => {
      const { api, doc } = TYPE_INFO[x.type]!
      let row: DartRow | null
      try {
        // 정형 API 먼저, 없으면(정정 공시 등) 원문
        if (api) calls++
        row = (api && (await dartGet<DartRow>(api, { corp_code: x.corp_code, bgn_de: x.rcept_dt, end_de: x.rcept_dt }))?.list?.find(r => r.rcept_no === x.rcept_no)) || null
        if (!row && doc) {
          calls++
          row = await dartDoc(x.rcept_no, x.type)
        }
      }
      catch (e) {
        // DART 오류는 저장하지 않는다: 저장하면 "값 없음"으로 굳어버림. 다음 수집 때 다시 시도
        console.warn(`[collect] ${x.rcept_no} 조회 실패, 다음에 재시도`, e)
        failed++
        return
      }
      await d.prepare(`INSERT OR IGNORE INTO disclosures
        (rcept_no, corp_code, corp_name, stock_code, report_type, report_nm, filed_at, raw_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(x.rcept_no, x.corp_code, x.corp_name, x.stock_code, x.type, x.report_nm.replace(/\s+/g, ' ').trim(), x.rcept_dt, row ? JSON.stringify(row) : null)
      saved++
    }))
  }

  const left = todo.length - now.length + failed
  // 지난 날짜를 다 모았으면 기록 → 피드 API가 더는 DART를 묻지 않음. 오늘은 공시가 계속 올라오므로 기록하지 않음
  if (!left && date < todayKst()) await d.prepare('INSERT OR IGNORE INTO collected_days (filed_at) VALUES (?)').run(date)
  return { saved, left, calls }
}
