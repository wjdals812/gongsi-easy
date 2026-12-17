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

let ready: Promise<unknown> | undefined

export async function db() {
  const d = useDatabase()
  ready ??= d.exec(`
    CREATE TABLE IF NOT EXISTS disclosures (
      rcept_no TEXT PRIMARY KEY,
      corp_code TEXT NOT NULL,
      corp_name TEXT NOT NULL,
      stock_code TEXT NOT NULL,
      report_type TEXT NOT NULL,
      report_nm TEXT NOT NULL,
      filed_at TEXT NOT NULL,
      raw_json TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS disclosures_filed_at ON disclosures (filed_at);
  `)
  await ready
  return d
}
