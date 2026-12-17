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
    query: { crtfc_key: dartApiKey, ...query },
  })
  if (res.status === '013') return null
  if (res.status !== '000') throw createError({ statusCode: 502, message: `DART ${res.status}: ${res.message}` })
  return res
}

/** 공급계약 원문을 받아 필드로. 원문이 없거나 금액을 못 읽으면 null */
export async function dartContract(rceptNo: string) {
  const { dartApiKey } = useRuntimeConfig()
  const buf = await $fetch('https://opendart.fss.or.kr/api/document.xml', {
    query: { crtfc_key: dartApiKey, rcept_no: rceptNo },
    responseType: 'arrayBuffer',
  })
  const xml = unzipFirst(Buffer.from(buf as ArrayBuffer))
  const row = xml && parseContract(xml.toString('utf8'))
  return row?.amount ? row : null
}
