// DART는 User-Agent 가 없으면 error1.html 로 리다이렉트한다. Node fetch 는 자동으로 붙이지만 Cloudflare Workers 는 안 붙임
const headers = { 'User-Agent': 'gongsi-easy' }

interface DartResponse<T> {
  status: string // 000 정상, 013 데이터 없음
  message: string
  total_page?: number
  list?: T[]
}

/** DART OpenAPI GET. 데이터 없음(013)이면 null, 그 외 오류는 502 */
export async function dartGet<T>(api: string, query: Record<string, string | number>) {
  const { dartApiKey } = useRuntimeConfig()
  const res = await $fetch<DartResponse<T>>(`https://opendart.fss.or.kr/api/${api}.json`, {
    headers,
    query: { crtfc_key: dartApiKey, ...query },
  })
  if (res.status === '013') return null
  if (res.status !== '000') throw createError({ statusCode: 502, message: `DART ${res.status}: ${res.message}` })
  return res
}

/** 공시 원문을 받아 유형별 필드로(DOC_CODES 코드, 없으면 DOC_FIELDS 라벨). 원문이 없거나 아무 값도 못 읽으면 null */
export async function dartDoc(rceptNo: string, type: string) {
  const { dartApiKey } = useRuntimeConfig()
  const buf = await $fetch('https://opendart.fss.or.kr/api/document.xml', {
    headers,
    query: { crtfc_key: dartApiKey, rcept_no: rceptNo },
    responseType: 'arrayBuffer',
  })
  const b = Buffer.from(buf as ArrayBuffer)
  // 오류 응답은 던진다 → collect가 저장하지 않고 다음에 재시도. 공시 직후 1시간 넘게 014(원문 없음)가 오기도 함
  // ponytail: 원문이 끝내 안 생기면 그 공시는 계속 재시도(호출 1~2번씩)되고 그 날짜는 완료 기록이 안 됨. 실제로 보이면 횟수 제한 추가
  const err = dartError(b)
  if (err) throw createError({ statusCode: 502, message: `DART document ${err}` })
  const xml = unzipFirst(b)?.toString('utf8')
  const row = xml && (DOC_CODES[type] ? parseCodes(xml, DOC_CODES[type]) : parseDoc(xml, DOC_FIELDS[type]!))
  return row && Object.values(row).some(v => v && v !== '-') ? row : null
}
