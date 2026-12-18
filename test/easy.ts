// 실행: npm test  (node 가 타입만 지우고 바로 실행)
// 샘플 행은 2026-12-15~16 실제 DART 응답에서 필요한 필드만 옮긴 것
import assert from 'node:assert/strict'
import { num, rawOf, TERMS, toEasy, TYPE_INFO, typeOf, won } from '../server/utils/easy.ts'
import { dartError, DOC_CODES, DOC_FIELDS, parseCodes, parseDoc, unzipFirst } from '../server/utils/doc.ts'

assert.equal(num('3,000,000,000'), 3e9)
assert.equal(num('-'), null)
assert.equal(won(3e9), '30억원')
assert.equal(won(4_999_989_000), '50억원')
assert.equal(won(34_996_780), '3,500만원')
assert.equal(won(1.25e12), '1.3조원')

assert.equal(typeOf('주요사항보고서(전환사채권발행결정)'), '전환사채')
assert.equal(typeOf('단일판매ㆍ공급계약체결'), '공급계약')
assert.equal(typeOf('주요사항보고서(자기주식취득신탁계약체결결정)'), null)
assert.equal(typeOf('투자설명서(집합투자증권)'), null)
assert.equal(typeOf('유상증자결정(종속회사의주요경영사항)'), null)
assert.equal(typeOf('기타주요경영사항 (유상증자결정(제3자배정-소액공모) 철회)'), null)
assert.equal(toEasy('유상증자', null, '[기재정정]주요사항보고서(유상증자결정)').points[0], '이전에 낸 공시 내용을 고친 정정 공시예요.')
assert.equal(toEasy('유상증자', null).points.length, 1) // 기본 설명 배열이 정정 안내로 오염되지 않음

// 유상증자 (HLB펩): 3,888,528 / 9,493,947 = 40.96%
const piic = toEasy('유상증자', { nstk_ostk_cnt: '3,888,528', bfic_tisstk_ostk: '9,493,947', fdpp_op: '11,999,997,408', fdpp_fclt: '-', ic_mthn: '제3자배정증자' })
assert.equal(piic.summary, '새 주식 3,888,528주를 찍어 120억원을 모아요.')
assert.ok(piic.points[0]!.includes('41%'))
assert.ok(piic.points[1]!.includes('운영자금 120억원'))

// 전환사채 (엑스페릭스)
const cb = toEasy('전환사채', { bd_fta: '3,000,000,000', cv_prc: '1,939', cvisstk_cnt: '1,547,189', cvisstk_tisstk_vs: '4.07', bdis_mthn: '사모' })
assert.ok(cb.summary.startsWith('30억원을 빌려요'))
assert.ok(cb.points.some(p => p.includes('1,547,189주') && p.includes('4.07%')))

// 자기주식 취득 (멀티캠퍼스)
assert.equal(toEasy('자기주식취득', { aqpln_stk_ostk: '173,010', aqpln_prc_ostk: '4,999,989,000' }).summary, '회사가 자기 회사 주식 173,010주를 50억원어치 사들여요.')

// 공급계약 원문 파싱: 정정 공시 앞의 "정정전/정정후" 표(라벨도 입력칸)는 건너뛰고 본문 표 값을 읽어야 함
const html = `
<tr><td><span>3. 정정사유</span></td><td><span class="xforms_input">고객사의 요청에 따른 계약금액 변경</span></td></tr>
<tr><td><span class="xforms_input">2. 계약내역 - 계약금액(원)</span></td><td><span class="xforms_input">119,112,745,680</span></td><td><span class="xforms_input">198,570,648,140</span></td></tr>
<tr><td><span>- 체결계약명</span></td><td><span class="xforms_input">의약품 위탁생산계약</span></td></tr>
<tr><td rowspan="4"><span>2. 계약내역</span></td><td><span>계약금액(원)</span></td><td><span class="xforms_input">198,570,648,140</span></td></tr>
<tr><td><span>최근매출액(원)</span></td><td><span class="xforms_input">3,694,588,767,068</span></td></tr>
<tr><td><span>매출액대비(%)</span></td><td><span class="xforms_input">5.37</span></td></tr>
<tr><td><span>3. 계약상대</span></td><td><span class="xforms_input">아시아 소재 제약사</span></td></tr>`
const c = parseDoc(html, DOC_FIELDS.공급계약!)
assert.equal(c.amount, '198,570,648,140')
assert.equal(c.fix_reason, '고객사의 요청에 따른 계약금액 변경')
const ce = toEasy('공급계약', c, '[기재정정]단일판매ㆍ공급계약체결')
assert.equal(ce.summary, '1,985.7억원 규모 계약을 맺었어요. 최근 매출액의 5.37%예요.')
assert.equal(ce.points[1], '고친 이유: 고객사의 요청에 따른 계약금액 변경')
assert.ok(ce.points.includes('계약 상대: 아시아 소재 제약사'))
assert.equal(toEasy('공급계약', { amount: '100,000,000,000', ratio: '250.80' }).summary, '1,000억원 규모 계약을 맺었어요. 최근 매출액의 250.8%예요.')

// 최대주주 관련 보고서명 분류: 이름이 겹치므로 구체적인 유형이 먼저 잡혀야 함
assert.equal(typeOf('[기재정정]최대주주변경'), '최대주주변경')
assert.equal(typeOf('최대주주변경을수반하는주식담보제공계약체결'), '주식담보계약')
assert.equal(typeOf('최대주주변경을수반하는주식담보제공계약해제ㆍ취소등'), '주식담보해제')
assert.equal(typeOf('최대주주변경을수반하는주식양수도계약체결'), '지분매각계약')
assert.equal(typeOf('최대주주변경을수반하는주식양수도계약해제ㆍ취소등'), '지분매각취소')
assert.equal(typeOf('최대주주등소유주식변동신고서(최대주주변경시)'), null)
assert.equal(typeOf('최대주주인명목회사·조합등의최대주주변경'), null)

// 최대주주변경 원문: "최대주주등"·"소유비율" 라벨이 변경전/후로 두 번씩 나옴 (써니전자 12/16 구조)
const mx = parseDoc(`
<td><span>변경전</span></td><td><span>최대주주등</span></td><td><span class="xforms_input">위드윈투자조합91호</span></td>
<td><span>소유비율(%)</span></td><td><span class="xforms_input">9.6</span></td>
<td><span>변경후</span></td><td><span>최대주주등</span></td><td><span class="xforms_input">에스엔디코 1호조합</span></td>
<td><span>소유비율(%)</span></td><td><span class="xforms_input">19.15</span></td>
<td><span>2. 변경사유</span></td><td><span class="xforms_input">유상증자(제3자배정) 납입에 따른 최대주주 변경</span></td>`, DOC_FIELDS.최대주주변경!)
const mxe = toEasy('최대주주변경', mx)
assert.equal(mxe.summary, '최대주주가 바뀌었어요: 위드윈투자조합91호 → 에스엔디코 1호조합')
assert.equal(mxe.points[0], '지분율: 9.6% → 19.15%')

// 주식담보: 담보 처분 후 지분율 0 도 표시해야 함 (MSDI)
const pledge = toEasy('주식담보계약', { holder: '에스엔디코1호조합', now_rt: '19.15', after_rt: '0', debt: '9,000,000,000' })
assert.equal(pledge.summary, '최대주주(에스엔디코1호조합)가 주식을 담보로 맡기고 90억원을 빌렸어요.')
assert.ok(pledge.points[1]!.includes('19.15% → 0%'))

// 지분 매각 계약 (아이비젼웍스)
const sale = toEasy('지분매각계약', { seller: '길기재', buyer: '주식회사 티엘홀딩스', shares: '1,500,000', price: '10,000', amount: '15,000,000,000', ratio: '21.77' })
assert.equal(sale.summary, '최대주주(길기재)가 지분을 주식회사 티엘홀딩스에게 150억원에 넘기기로 계약했어요.')

// 유상증자 정정 공시 원문(DART XML): 코드로 읽고, 정정 표 첫 줄의 사유를 가져옴 (이원컴포텍 12/16 구조)
const corrXml = (reason: string) => `<CORRECTION><TABLE><TR><TD>3. 정정사항</TD></TR></TABLE><TABLE><THEAD><TR>
<TH>항  목</TH><TH>정정사유</TH><TH>정 정 전</TH><TH>정 정 후</TH></TR></THEAD>
<TBODY><TR><TD>1. 신주의 종류와 수</TD><TD ROWSPAN="3">${reason}</TD><TD>보통주식 754,301주</TD><TD>보통주식 964,000주</TD></TR></TBODY></TABLE></CORRECTION>`
const pc = parseCodes(`${corrXml('제3자배정 대상자및 발행조건 변경')}
<TD>보통주식 (주)</TD><TE ACODE="CST_CNT">964,000</TE><TE ACODE="BFR_CST_CNT">7,976,072</TE>
<TE ACODE="FND_USE2">-</TE><TE ACODE="FND_USE_RD">2,410,000,000</TE><TU AUNIT="CI_MTH">제3자배정증자</TU>
<TE ACODE="CST_CNT">999</TE>`, DOC_CODES.유상증자!)
assert.equal(pc.nstk_ostk_cnt, '964,000') // 같은 코드면 첫 값
assert.equal(pc.fix_reason, '제3자배정 대상자및 발행조건 변경')
const pce = toEasy('유상증자', pc, '[기재정정]주요사항보고서(유상증자결정)')
assert.equal(pce.summary, '새 주식 964,000주를 찍어 24.1억원을 모아요.')
assert.ok(pce.points.includes('돈 쓰는 곳: 빚 갚는 데(채무상환) 24.1억원'))
assert.equal(parseCodes('<TE ACODE="CST_CNT">1</TE>', DOC_CODES.유상증자!).fix_reason, '') // 정정 표 없음

// 전환사채·자기주식 원문도 같은 코드 방식 (엑스페릭스·하츠 12/15~16 구조)
const cbDoc = toEasy('전환사채', parseCodes('<TE ACODE="DNM_SUM">3,000,000,000</TE><TE ACODE="EXE_PRC">1,939</TE><TE ACODE="STK_CNT">1,547,189</TE><TE ACODE="STK_RT">4.07</TE><TU AUNIT="ISSU_MTH">사모</TU>', DOC_CODES.전환사채!))
assert.equal(cbDoc.summary, cb.summary)
assert.ok(cbDoc.points.some(p => p.includes('1,547,189주') && p.includes('4.07%')))
assert.equal(toEasy('자기주식처분', parseCodes('<TE ACODE="SEL_OSTK">13,132</TE><TE ACODE="SEL_OSTK_PRC">34,996,780</TE><TE ACODE="SEL_MTH_ETC">13,132</TE>', DOC_CODES.자기주식처분!)).summary, '회사가 가지고 있던 자기 주식 13,132주를 3,500만원어치 내놓아요.')

// 정정으로 숫자가 전부 지워짐 (프롬바이오 "청회" 오타, 코아스템켐온 해제)
const gone = '정정하면서 주요 숫자가 모두 지워졌어요. 철회나 취소일 수 있으니 고친 이유를 확인해 보세요.'
assert.equal(toEasy('유상증자', { nstk_ostk_cnt: '-', ic_mthn: '일반공모증자', fix_reason: '유상증자 결정 청회' }, '[기재정정]주요사항보고서(유상증자결정)').summary, gone)
assert.equal(toEasy('전환사채', { bd_fta: '-', bdis_mthn: '사모', fix_reason: '합의해제' }, '[기재정정]주요사항보고서(전환사채권발행결정)').summary, gone)
assert.notEqual(toEasy('전환사채', { bd_fta: '-', cv_prc: '1,939', fix_reason: '단순기재정정' }, '[기재정정]x').summary, gone) // 숫자가 하나라도 있으면 아님
assert.notEqual(toEasy('전환사채', { bd_fta: '-' }, '[첨부정정]x').summary, gone) // 고친 이유 없으면 아님

// 무상수증은 금액이 "-" (케이옥션 12/2)
assert.equal(toEasy('자기주식취득', { aqpln_stk_ostk: '50,000', aqpln_prc_ostk: '-', aq_mth: '무상수증' }).summary, '회사가 자기 회사 주식 50,000주를 돈을 내지 않고 넘겨받아요(무상수증).')

// 정정 표 첫 줄이 가로로 합친 안내문이면 건너뜀 (아이에이 12/8)
assert.equal(parseCodes(corrXml('일정 변경').replace('<TBODY>', '<TBODY><TR><TD COLSPAN="4">※ 정정 사항은 굵은 글씨</TD></TR>'), DOC_CODES.유상증자!).fix_reason, '일정 변경')

// 보통주 없이 기타주식만 발행 (올릭스 12/15)
const pref = toEasy('유상증자', { nstk_ostk_cnt: '-', nstk_estk_cnt: '370,000', bfic_tisstk_ostk: '22,877,508', fdpp_op: '40,520,920,000' })
assert.equal(pref.summary, '새 주식 370,000주(우선주 등 기타주식)를 찍어 405.2억원을 모아요.')
assert.ok(!pref.points.some(p => p.includes('늘어나요'))) // 보통주 대비 희석률은 계산하지 않음

// 정정 공시로 낸 유상증자 철회 (드림인사이트): 값이 전부 "-"
const wd = toEasy('유상증자', parseCodes(`${corrXml('제3자배정 대상자의 주금 미납에따른 유상증자 철회')}<TE ACODE="CST_CNT">-</TE>`, DOC_CODES.유상증자!), '[기재정정]주요사항보고서(유상증자결정)')
assert.equal(wd.summary, '유상증자를 철회했어요. 새 주식을 찍지 않아요.')
assert.equal(wd.points[1], '고친 이유: 제3자배정 대상자의 주금 미납에따른 유상증자 철회')

// zip 아닌 응답(DART 오류 XML)은 null
assert.equal(unzipFirst(Buffer.from('<result><status>014</status></result>')), null)
// 공시 직후엔 원문이 아직 없어 014가 온다 (2026-12-17 키움증권 등 12건) → 오류로 구분해야 "값 없음"으로 굳지 않음
assert.equal(dartError(Buffer.from('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><result><status>014</status><message>파일이 존재하지 않습니다.</message></result>')), '014')
assert.equal(dartError(Buffer.from([0x50, 0x4B, 0x03, 0x04, 0, 0])), null) // zip은 오류 아님

// 정형 데이터 없으면 기본 설명
assert.equal(toEasy('유상증자', null).summary, '주식을 새로 찍어서 돈을 모아요.')

// 자기주식처분 장내 매도: 세종텔레콤 2026-03-04 원문 코드
const dpMkt = toEasy('자기주식처분', parseCodes('<TE ACODE="SEL_OSTK">6,693</TE><TE ACODE="SEL_MTH_MRK">6,693</TE><TE ACODE="SEL_MTH_OVT">-</TE><TE ACODE="SEL_MTH_ETC">-</TE>', DOC_CODES.자기주식처분!))
assert.ok(dpMkt.points.includes('방법: 장내 매도'))

// 모든 유형에 용어 풀이가 있음 (새 유형 추가 시 빠뜨리지 않게)
for (const t of Object.keys(TYPE_INFO)) assert.ok(TERMS[t]?.length, `용어 풀이 없음: ${t}`)

// 원문 숫자: 저장된 문자열 그대로, 빈값·"-"는 빼고 DART 양식 순서대로
assert.deepEqual(rawOf('공급계약', { ratio: '9.71', amount: '1,208,833,248,000', sales: '-' }), [['계약금액(원)', '1,208,833,248,000'], ['매출액대비(%)', '9.71']])
assert.deepEqual(rawOf('최대주주변경', { before_nm: 'A' }), [])
assert.deepEqual(rawOf('유상증자', null), [])

console.log('ok')
