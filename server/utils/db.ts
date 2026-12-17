// 공시 저장소. raw_json = 정형 API·원문에서 읽은 값(null이면 못 읽음). 쉬운말은 읽을 때 toEasy로 만든다
// ponytail: 쉬운말을 저장하지 않으므로 easy.ts를 고치면 지난 공시에도 바로 반영됨. LLM 문장을 붙이면 easy_text 컬럼 추가

export interface Saved {
  rcept_no: string
  corp_code: string
  corp_name: string
  stock_code: string
  report_type: string
  report_nm: string
  filed_at: string // YYYYMMDD
  raw_json: string | null
  created_at: string
}

/** 저장된 행 → 화면용 (쉬운말 포함) */
export const toItem = (r: Saved) => {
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
}

let ready: Promise<unknown> | undefined

export async function db() {
  const d = useDatabase()
  // D1 의 exec 는 한 줄에 한 문장만 받는다 (여러 줄 CREATE TABLE 은 실패)
  ready ??= d.exec([
    'CREATE TABLE IF NOT EXISTS disclosures (rcept_no TEXT PRIMARY KEY, corp_code TEXT NOT NULL, corp_name TEXT NOT NULL, stock_code TEXT NOT NULL, report_type TEXT NOT NULL, report_nm TEXT NOT NULL, filed_at TEXT NOT NULL, raw_json TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);',
    'CREATE INDEX IF NOT EXISTS disclosures_filed_at ON disclosures (filed_at);',
    'CREATE INDEX IF NOT EXISTS disclosures_stock_code ON disclosures (stock_code);',
    // 빠짐없이 다 모은 지난 날짜 (collect.ts)
    'CREATE TABLE IF NOT EXISTS collected_days (filed_at TEXT PRIMARY KEY);',
  ].join('\n'))
  await ready
  return d
}
