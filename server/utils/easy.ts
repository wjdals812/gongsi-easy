// 공시 정형 데이터 → 쉬운말. 숫자는 API 값 그대로 또는 API 값끼리의 계산만 쓴다 (지어내지 않음)
// 외부 import 없음 — test/easy.ts 에서 node 로 직접 실행하기 위함

export type DartRow = Record<string, string>
export interface Easy { summary: string, points: string[] }

/** "3,000,000" → 3000000, "-"·빈값 → null */
export const num = (s?: string) => {
  if (!s || s.trim() === '-') return null
  const v = Number(s.replace(/,/g, ''))
  return Number.isFinite(v) ? v : null
}
const text = (s?: string) => (s && s.trim() !== '-' ? s.replace(/\s+/g, ' ').trim() : null)
const trim0 = (s: string) => s.replace(/\.0$/, '')

/** 원 단위 금액 → "1.2조원" / "120억원" / "3,500만원" */
export const won = (v: number) => {
  const f = (x: number) => x.toLocaleString('ko-KR', { maximumFractionDigits: 1 })
  if (v >= 1e12) return `${f(v / 1e12)}조원`
  if (v >= 1e8) return `${f(v / 1e8)}억원`
  return `${Math.round(v / 1e4).toLocaleString('ko-KR')}만원`
}
const shares = (v: number) => `${v.toLocaleString('ko-KR')}주`

const FUND_PURPOSE: [string, string][] = [
  ['fdpp_fclt', '시설자금'],
  ['fdpp_bsninh', '영업양수자금'],
  ['fdpp_op', '운영자금'],
  ['fdpp_dtrp', '빚 갚는 데(채무상환)'],
  ['fdpp_ocsa', '다른 회사 증권 취득'],
  ['fdpp_etc', '기타'],
]

const ISSUE_METHOD: Record<string, string> = {
  제3자배정증자: '특정 투자자에게만 새 주식을 줘요.',
  주주배정증자: '기존 주주에게 먼저 살 기회를 줘요.',
  일반공모증자: '누구나 청약할 수 있어요.',
  주주배정후실권주일반공모: '기존 주주에게 먼저 주고, 남은 주식은 누구나 청약할 수 있어요.',
}

const BUILDERS: Record<string, (r: DartRow) => Easy> = {
  유상증자: (r) => {
    const add = num(r.nstk_ostk_cnt)
    const before = num(r.bfic_tisstk_ostk)
    const funds = FUND_PURPOSE.map(([k, label]) => [label, num(r[k])] as const).filter(([, v]) => v)
    const total = funds.reduce((s, [, v]) => s + v!, 0)
    const points: string[] = []
    if (add && before) points.push(`지금 주식 수(${shares(before)}) 대비 ${trim0(((add / before) * 100).toFixed(1))}% 늘어나요. 기존 주주 몫이 그만큼 묽어질 수 있어요.`)
    if (funds.length) points.push(`돈 쓰는 곳: ${funds.map(([l, v]) => `${l} ${won(v!)}`).join(', ')}`)
    const m = text(r.ic_mthn)
    if (m) points.push(`방식: ${m}${ISSUE_METHOD[m.replace(/\s/g, '')] ? ` — ${ISSUE_METHOD[m.replace(/\s/g, '')]}` : ''}`)
    const summary = add
      ? `새 주식 ${shares(add)}를 찍어${total ? ` ${won(total)}을` : ''} 모아요.`
      : TYPE_INFO.유상증자.summary
    return { summary, points }
  },

  전환사채: (r) => {
    const amt = num(r.bd_fta)
    const points: string[] = []
    if (text(r.cv_prc)) points.push(`주식으로 바꾸는 가격: 1주당 ${r.cv_prc}원`)
    const cnt = num(r.cvisstk_cnt)
    if (cnt) points.push(`모두 주식으로 바뀌면 새 주식 ${shares(cnt)}가 생겨요${text(r.cvisstk_tisstk_vs) ? ` (지금 주식 수의 ${r.cvisstk_tisstk_vs}%)` : ''}. 기존 주주 몫이 묽어질 수 있어요.`)
    if (text(r.cvrqpd_bgd)) points.push(`주식으로 바꿀 수 있는 시점: ${r.cvrqpd_bgd}부터`)
    if (text(r.bd_intr_ex) || text(r.bd_intr_sf)) points.push(`이자: 표면 ${text(r.bd_intr_ex) ?? '-'}%, 만기까지 보유 시 ${text(r.bd_intr_sf) ?? '-'}%`)
    if (text(r.bd_mtd)) points.push(`만기: ${r.bd_mtd}`)
    if (text(r.bdis_mthn) === '사모') points.push('사모 발행 — 특정 투자자에게만 팔아요.')
    return {
      summary: amt ? `${won(amt)}을 빌려요. 나중에 주식으로 바꿔줄 수 있는 채권(전환사채)이에요.` : TYPE_INFO.전환사채.summary,
      points,
    }
  },

  자기주식취득: (r) => {
    const cnt = num(r.aqpln_stk_ostk)
    const amt = num(r.aqpln_prc_ostk)
    const points: string[] = []
    if (text(r.aqexpd_bgd)) points.push(`기간: ${r.aqexpd_bgd} ~ ${text(r.aqexpd_edd) ?? ''}`)
    if (text(r.aq_pp)) points.push(`목적: ${text(r.aq_pp)}`)
    if (text(r.aq_mth)) points.push(`방법: ${text(r.aq_mth)}`)
    points.push('회사가 사들인 주식은 시장에 도는 물량에서 빠져요.')
    return {
      summary: cnt && amt ? `회사가 자기 회사 주식 ${shares(cnt)}를 ${won(amt)}어치 사들여요.` : TYPE_INFO.자기주식취득.summary,
      points,
    }
  },

  자기주식처분: (r) => {
    const cnt = num(r.dppln_stk_ostk)
    const amt = num(r.dppln_prc_ostk)
    const points: string[] = []
    if (text(r.dpstk_prc_ostk)) points.push(`1주당 가격: ${r.dpstk_prc_ostk}원`)
    if (text(r.dpprpd_bgd)) points.push(`기간: ${r.dpprpd_bgd} ~ ${text(r.dpprpd_edd) ?? ''}`)
    if (text(r.dp_pp)) points.push(`목적: ${text(r.dp_pp)}`)
    const how = [['dp_m_mkt', '장내 매도'], ['dp_m_ovtm', '시간외 대량매매'], ['dp_m_otc', '장외 처분'], ['dp_m_etc', '기타']]
      .filter(([k]) => num(r[k])).map(([, l]) => l)
    if (how.length) points.push(`방법: ${how.join(', ')}`)
    return {
      summary: cnt && amt ? `회사가 가지고 있던 자기 주식 ${shares(cnt)}를 ${won(amt)}어치 내놓아요.` : TYPE_INFO.자기주식처분.summary,
      points,
    }
  },

  // 원문 파싱 결과(parseContract) 기준
  공급계약: (r) => {
    const amt = num(r.amount)
    const sales = num(r.sales)
    const ratio = num(r.ratio)
    const points: string[] = []
    if (text(r.fix_reason)) points.push(`고친 이유: ${text(r.fix_reason)}`)
    if (text(r.contract_nm)) points.push(`계약 내용: ${text(r.contract_nm)}`)
    if (text(r.party)) points.push(`계약 상대: ${text(r.party)}`)
    if (text(r.start)) points.push(`계약 기간: ${r.start} ~ ${text(r.end) ?? ''}`)
    if (sales) points.push(`최근 매출액: ${won(sales)} — 매출 대비 비중이 클수록 실적에 주는 영향이 커요.`)
    return {
      summary: amt && ratio !== null ? `${won(amt)} 규모 계약을 맺었어요. 최근 매출액의 ${ratio}%예요.` : TYPE_INFO.공급계약.summary,
      points,
    }
  },
}

/** 유형별 정형 API 이름과, 정형 데이터가 없을 때의 기본 설명 */
export const TYPE_INFO: Record<string, { re: RegExp, api?: string, summary: string, points: string[] }> = {
  유상증자: { re: /유상증자결정/, api: 'piicDecsn', summary: '주식을 새로 찍어서 돈을 모아요.', points: ['기존 주주 몫이 묽어질 수 있어요. 원문에서 새 주식 수와 모으는 금액을 확인해 보세요.'] },
  전환사채: { re: /전환사채권발행결정/, api: 'cvbdIsDecsn', summary: '지금은 빚이지만 나중에 주식으로 바뀔 수 있는 채권(전환사채)을 발행해요.', points: ['주식으로 바뀌면 기존 주주 몫이 묽어질 수 있어요.'] },
  자기주식취득: { re: /자기주식취득결정/, api: 'tsstkAqDecsn', summary: '회사가 자기 회사 주식을 사들여요.', points: ['회사가 사들인 주식은 시장에 도는 물량에서 빠져요.'] },
  자기주식처분: { re: /자기주식처분결정/, api: 'tsstkDpDecsn', summary: '회사가 가지고 있던 자기 주식을 내놓아요.', points: [] },
  공급계약: { re: /공급계약체결/, summary: '큰 판매·공급 계약을 맺었어요.', points: ['계약 금액이 최근 매출의 몇 %인지가 핵심이에요. 원문의 "매출액 대비" 항목을 확인해 보세요.'] },
  최대주주변경: { re: /최대주주변경/, summary: '회사의 최대주주(가장 많은 주식을 가진 주주)가 바뀌어요.', points: ['누가 새 최대주주가 되는지 원문에서 확인해 보세요.'] },
}

/** 보고서명 → 유형 (없으면 null). 철회·자회사 공시는 설명이 달라 제외 */
export const typeOf = (reportNm: string) => {
  const name = reportNm.replace(/\s/g, '')
  if (/철회|종속회사|자회사/.test(name)) return null
  return Object.keys(TYPE_INFO).find(t => TYPE_INFO[t]!.re.test(name)) ?? null
}

/** 정형 데이터가 있으면 숫자 넣은 문장, 없으면 유형 기본 설명. 정정 공시면 안내를 맨 앞에 */
export const toEasy = (type: string, row: DartRow | null, reportNm = ''): Easy => {
  const build = BUILDERS[type]
  const easy = row && build ? build(row) : { summary: TYPE_INFO[type]!.summary, points: [...TYPE_INFO[type]!.points] }
  if (reportNm.includes('정정')) easy.points.unshift('이전에 낸 공시 내용을 고친 정정 공시예요.')
  return easy
}
