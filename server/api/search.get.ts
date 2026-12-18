// 종목 검색: 회사명 일부 또는 종목코드. DB에 공시가 모인 회사만, DART 호출 없음
// ponytail: 상장사 전체 검색이 필요해지면 DART 회사 목록(corpCode.xml)을 테이블로

export default defineEventHandler(async (event) => {
  const q = String(getQuery(event).q ?? '').trim().slice(0, 30)
  if (!q) return []
  // % _ 는 LIKE 와일드카드라 글자 그대로 찾게 이스케이프
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
  // 회사별 한 줄. 이름은 가장 최근 공시의 것 (SQLite: MAX와 같이 쓴 컬럼은 그 행 값)
  return await (await db()).prepare(
    `SELECT corp_name, stock_code, COUNT(*) AS count, MAX(filed_at) AS last_filed
     FROM disclosures
     WHERE stock_code != '' AND (corp_name LIKE ?1 ESCAPE '\\' OR stock_code LIKE ?1 ESCAPE '\\')
     GROUP BY stock_code
     ORDER BY (corp_name = ?2 OR stock_code = ?2) DESC, count DESC, corp_name
     LIMIT 20`,
  ).all(like, q) as { corp_name: string, stock_code: string, count: number, last_filed: string }[]
})
