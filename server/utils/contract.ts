// 공급계약 공시 원문(document.xml) → 필드. DART가 정형 API를 주지 않는 유형이라 원문 표를 읽는다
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

/**
 * 원문 표의 <td>를 순서대로 훑어, 라벨 칸(입력칸 아님) 바로 뒤의 첫 입력칸 값을 읽는다.
 * 정정 공시 앞부분의 "정정전/정정후" 표는 라벨도 입력칸이라 자연스럽게 건너뛴다.
 */
export function parseContract(html: string): Record<string, string> {
  const cells = [...html.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => ({
    input: m[1]!.includes('xforms_input'),
    text: m[1]!.replace(/<br[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(),
  }))
  const after = (re: RegExp) => {
    const i = cells.findIndex(c => !c.input && re.test(c.text.replace(/\s/g, '')))
    return i < 0 ? '' : (cells.slice(i + 1).find(c => c.input)?.text ?? '')
  }
  return {
    contract_nm: after(/^-?체결계약명$/),
    amount: after(/^계약금액(총액)?\(원\)$/),
    sales: after(/^최근매출액\(원\)$/),
    ratio: after(/^매출액대비\(%\)$/),
    party: after(/^\d+\.계약상대(방)?$/),
    start: after(/^시작일$/),
    end: after(/^종료일$/),
    fix_reason: after(/^\d+\.정정사유$/),
  }
}
