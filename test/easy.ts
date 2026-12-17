// 실행: npm test  (node 가 타입만 지우고 바로 실행)
// 샘플 행은 2026-12-15~16 실제 DART 응답에서 필요한 필드만 옮긴 것
import assert from 'node:assert/strict'
import { num, toEasy, typeOf, won } from '../server/utils/easy.ts'
import { parseContract, unzipFirst } from '../server/utils/contract.ts'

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
const c = parseContract(html)
assert.equal(c.amount, '198,570,648,140')
assert.equal(c.fix_reason, '고객사의 요청에 따른 계약금액 변경')
const ce = toEasy('공급계약', c)
assert.equal(ce.summary, '1,985.7억원 규모 계약을 맺었어요. 최근 매출액의 5.37%예요.')
assert.ok(ce.points.includes('계약 상대: 아시아 소재 제약사'))
assert.equal(toEasy('공급계약', { amount: '100,000,000,000', ratio: '250.80' }).summary, '1,000억원 규모 계약을 맺었어요. 최근 매출액의 250.8%예요.')

// zip 아닌 응답(DART 오류 XML)은 null
assert.equal(unzipFirst(Buffer.from('<result><status>014</status></result>')), null)

// 정형 데이터 없으면 기본 설명
assert.equal(toEasy('유상증자', null).summary, '주식을 새로 찍어서 돈을 모아요.')

console.log('ok')
