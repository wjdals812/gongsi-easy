// 공시 원문(document.xml) → 필드. DART가 정형 API를 주지 않는 유형(공급계약·최대주주 관련)은 원문 표를 읽는다
import { inflateRawSync } from 'node:zlib'

/** zip 안에서 확장자가 맞는 첫 파일을 꺼낸다. zip이 아니면 null (DART 오류 응답은 XML로 옴) */
export function unzipFirst(buf: Buffer, ext = '.xml'): Buffer | null {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4B, 0x05, 0x06]))
  if (buf.readUInt32LE(0) !== 0x04034B50 || eocd < 0) return null
  let p = buf.readUInt32LE(eocd + 16) // 중앙 디렉터리 시작
  for (let i = buf.readUInt16LE(eocd + 10); i > 0; i--) {
    const nameLen = buf.readUInt16LE(p + 28)
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
    if (name.endsWith(ext)) {
      const local = buf.readUInt32LE(p + 42)
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
      const data = buf.subarray(start, start + buf.readUInt32LE(p + 20))
      return buf.readUInt16LE(p + 10) === 0 ? data : inflateRawSync(data)
    }
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32)
  }
  return null
}

/** 라벨 정규식(공백 제거 후 비교), 또는 [정규식, 같은 라벨 중 몇 번째(0부터)] */
type Field = RegExp | [RegExp, number]

/** 유형별로 원문 표에서 읽을 라벨 */
export const DOC_FIELDS: Record<string, Record<string, Field>> = {
  공급계약: {
    contract_nm: /^-?체결계약명$/,
    amount: /^계약금액(총액)?\(원\)$/,
    sales: /^최근매출액\(원\)$/,
    ratio: /^매출액대비\(%\)$/,
    party: /^\d+\.계약상대(방)?$/,
    start: /^시작일$/,
    end: /^종료일$/,
    fix_reason: /^\d+\.정정사유$/,
  },
  최대주주변경: {
    before_nm: [/^최대주주등$/, 0],
    before_rt: [/^소유비율\(%\)$/, 0],
    after_nm: [/^최대주주등$/, 1],
    after_rt: [/^소유비율\(%\)$/, 1],
    reason: /^\d+\.변경사유$/,
    date: /^\d+\.변경일자$/,
    fix_reason: /^\d+\.정정사유$/,
  },
  지분매각계약: {
    seller: /^-양도인$/,
    buyer: /^-양수인$/,
    shares: /^양수도주식수\(주\)$/,
    price: /^1주당가액\(원\)$/,
    amount: /^양수도대금\(원\)$/,
    date: /^-변경예정일자$/,
    ratio: /^-예정소유비율\(%\)$/,
    fix_reason: /^\d+\.정정사유$/,
  },
  지분매각취소: {
    reason: /^\d+\.계약해소사유$/,
    seller: /^-양도인$/,
    buyer: /^-양수인$/,
    amount: /^양수도대금\(원\)$/,
  },
  주식담보계약: {
    holder: /^-명칭\(/,
    now_rt: [/^지분율\(%\)$/, 0],
    after_rt: [/^지분율\(%\)$/, 1],
    debt: /^\d+\.채무\(차입\)금액총액\(원\)$/,
    fix_reason: /^\d+\.정정사유$/,
  },
  주식담보해제: {
    holder: /^-명칭\(/,
    reason: /^-해소사유$/,
    released: /^-해소된담보제공주식수\(주\)$/,
  },
}

/**
 * 원문 표의 <td>를 순서대로 훑어, n번째로 나오는 라벨 칸(입력칸 아님) 바로 뒤의 첫 입력칸 값을 읽는다.
 * 정정 공시 앞부분의 "정정전/정정후" 표는 라벨도 입력칸이라 자연스럽게 건너뛴다.
 */
export function parseDoc(html: string, fields: Record<string, Field>): Record<string, string> {
  const cells = [...html.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => ({
    input: m[1]!.includes('xforms_input'),
    text: m[1]!.replace(/<br[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(),
  }))
  const read = (f: Field) => {
    const [re, nth] = Array.isArray(f) ? f : [f, 0]
    const i = cells.map((c, i) => (!c.input && re.test(c.text.replace(/\s/g, '')) ? i : -1)).filter(i => i >= 0)[nth]
    return i === undefined ? '' : (cells.slice(i + 1).find(c => c.input)?.text ?? '')
  }
  return Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, read(f)]))
}
