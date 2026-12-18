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
/** 원문 서술(사유 등)이 길면 자른다 */
const cut = (s: string, n = 120) => (s.length > n ? `${s.slice(0, n)}…` : s)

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
    const common = num(r.nstk_ostk_cnt)
    const other = num(r.nstk_estk_cnt) // 우선주 등 기타주식
    const add = common ?? other
    const before = num(r.bfic_tisstk_ostk)
    const funds = FUND_PURPOSE.map(([k, label]) => [label, num(r[k])] as const).filter(([, v]) => v)
    const total = funds.reduce((s, [, v]) => s + v!, 0)
    const points: string[] = []
    if (common && other) points.push(`기타주식(우선주 등) ${shares(other)}도 함께 찍어요.`)
    if (common && before) points.push(`지금 주식 수(${shares(before)}) 대비 ${trim0(((common / before) * 100).toFixed(1))}% 늘어나요. 기존 주주 몫이 그만큼 묽어질 수 있어요.`)
    if (funds.length) points.push(`돈 쓰는 곳: ${funds.map(([l, v]) => `${l} ${won(v!)}`).join(', ')}`)
    // 정정 공시로 철회를 알리는 경우(값이 전부 "-")
    if (!add && /철회/.test(r.fix_reason ?? '')) return { summary: '유상증자를 철회했어요. 새 주식을 찍지 않아요.', points }
    const m = text(r.ic_mthn)
    if (m) points.push(`방식: ${m}${ISSUE_METHOD[m.replace(/\s/g, '')] ? ` — ${ISSUE_METHOD[m.replace(/\s/g, '')]}` : ''}`)
    const summary = add
      ? `새 주식 ${shares(add)}${common ? '' : '(우선주 등 기타주식)'}를 찍어${total ? ` ${won(total)}을` : ''} 모아요.`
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
    const free = cnt && /무상/.test(r.aq_mth ?? '') // 무상수증: 돈 없이 넘겨받음
    return {
      summary: free
        ? `회사가 자기 회사 주식 ${shares(cnt)}를 돈을 내지 않고 넘겨받아요(무상수증).`
        : cnt && amt ? `회사가 자기 회사 주식 ${shares(cnt)}를 ${won(amt)}어치 사들여요.` : TYPE_INFO.자기주식취득.summary,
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
    if (text(r.contract_nm)) points.push(`계약 내용: ${text(r.contract_nm)}`)
    if (text(r.party)) points.push(`계약 상대: ${text(r.party)}`)
    if (text(r.start)) points.push(`계약 기간: ${r.start} ~ ${text(r.end) ?? ''}`)
    if (sales) points.push(`최근 매출액: ${won(sales)} — 매출 대비 비중이 클수록 실적에 주는 영향이 커요.`)
    return {
      summary: amt && ratio !== null ? `${won(amt)} 규모 계약을 맺었어요. 최근 매출액의 ${ratio}%예요.` : TYPE_INFO.공급계약.summary,
      points,
    }
  },

  // 이하 원문 파싱 결과(DOC_FIELDS) 기준. 지분율 0도 유효값이라 null 비교
  최대주주변경: (r) => {
    const before = text(r.before_nm)
    const after = text(r.after_nm)
    const [b, a] = [num(r.before_rt), num(r.after_rt)]
    const points: string[] = []
    if (b !== null && a !== null) points.push(`지분율: ${b}% → ${a}%`)
    if (text(r.reason)) points.push(`바뀐 이유: ${cut(text(r.reason)!)}`)
    if (text(r.date)) points.push(`바뀐 날: ${r.date}`)
    return { summary: before && after ? `최대주주가 바뀌었어요: ${before} → ${after}` : TYPE_INFO.최대주주변경.summary, points }
  },

  지분매각계약: (r) => {
    const [seller, buyer] = [text(r.seller), text(r.buyer)]
    const amt = num(r.amount)
    const points: string[] = []
    if (buyer) points.push(`계약대로 되면 새 최대주주: ${buyer}${text(r.ratio) ? ` (지분 ${num(r.ratio)}%)` : ''}`)
    if (num(r.shares)) points.push(`넘기는 주식: ${shares(num(r.shares)!)}${text(r.price) ? `, 1주당 ${r.price}원` : ''}`)
    if (text(r.date)) points.push(`최대주주가 바뀌는 날(예정): ${r.date}`)
    points.push(...TYPE_INFO.지분매각계약.points)
    return {
      summary: seller && buyer && amt ? `최대주주(${seller})가 지분을 ${buyer}에게 ${won(amt)}에 넘기기로 계약했어요.` : TYPE_INFO.지분매각계약.summary,
      points,
    }
  },

  지분매각취소: (r) => {
    const amt = num(r.amount)
    const points: string[] = []
    if (text(r.reason)) points.push(`이유: ${cut(text(r.reason)!)}`)
    if (text(r.seller) && text(r.buyer)) points.push(`원래 계약: ${text(r.seller)} → ${text(r.buyer)}${amt ? `, ${won(amt)}` : ''}`)
    return { summary: TYPE_INFO.지분매각취소.summary, points }
  },

  주식담보계약: (r) => {
    const holder = text(r.holder)
    const debt = num(r.debt)
    const [now, after] = [num(r.now_rt), num(r.after_rt)]
    const points = now !== null && after !== null
      ? ['지금 당장 최대주주가 바뀌는 건 아니에요.', `돈을 못 갚아 담보가 모두 처분되면 지분율이 ${now}% → ${after}%로 줄어 최대주주가 바뀔 수 있어요.`]
      : [...TYPE_INFO.주식담보계약.points]
    return {
      summary: holder && debt ? `최대주주(${holder})가 주식을 담보로 맡기고 ${won(debt)}을 빌렸어요.` : TYPE_INFO.주식담보계약.summary,
      points,
    }
  },

  주식담보해제: (r) => {
    const points: string[] = []
    if (text(r.reason)) points.push(`이유: ${cut(text(r.reason)!)}`)
    if (num(r.released)) points.push(`해당 주식: ${shares(num(r.released)!)}`)
    const holder = text(r.holder)
    return { summary: holder ? `최대주주(${holder}) 주식 담보 때문에 최대주주가 바뀔 수 있던 상황이 해소됐어요.` : TYPE_INFO.주식담보해제.summary, points }
  },
}

/** 유형별 데이터 출처(api: 정형 API, doc: 원문 파싱)와, 데이터가 없을 때의 기본 설명 */
export const TYPE_INFO: Record<string, { re: RegExp, api?: string, doc?: boolean, summary: string, points: string[] }> = {
  유상증자: { re: /유상증자결정/, api: 'piicDecsn', doc: true, summary: '주식을 새로 찍어서 돈을 모아요.', points: ['기존 주주 몫이 묽어질 수 있어요. 원문에서 새 주식 수와 모으는 금액을 확인해 보세요.'] },
  전환사채: { re: /전환사채권발행결정/, api: 'cvbdIsDecsn', doc: true, summary: '지금은 빚이지만 나중에 주식으로 바뀔 수 있는 채권(전환사채)을 발행해요.', points: ['주식으로 바뀌면 기존 주주 몫이 묽어질 수 있어요.'] },
  자기주식취득: { re: /자기주식취득결정/, api: 'tsstkAqDecsn', doc: true, summary: '회사가 자기 회사 주식을 사들여요.', points: ['회사가 사들인 주식은 시장에 도는 물량에서 빠져요.'] },
  자기주식처분: { re: /자기주식처분결정/, api: 'tsstkDpDecsn', doc: true, summary: '회사가 가지고 있던 자기 주식을 내놓아요.', points: [] },
  공급계약: { re: /공급계약체결/, doc: true, summary: '큰 판매·공급 계약을 맺었어요.', points: ['계약 금액이 최근 매출의 몇 %인지가 핵심이에요. 원문의 "매출액 대비" 항목을 확인해 보세요.'] },
  // 최대주주 관련: 보고서명이 서로 겹치므로 구체적인 것부터 검사 (객체 키 순서 = 검사 순서)
  지분매각취소: { re: /최대주주변경을수반하는주식양수도계약해제/, doc: true, summary: '최대주주를 바꾸려던 주식 매매 계약이 없던 일이 됐어요.', points: [] },
  지분매각계약: { re: /최대주주변경을수반하는주식양수도계약체결/, doc: true, summary: '최대주주가 지분을 넘기기로 계약했어요. 계약대로 되면 최대주주가 바뀌어요.', points: ['최대주주 지분을 넘길 때는 경영권도 함께 넘어가는 경우가 많아요.'] },
  주식담보해제: { re: /최대주주변경을수반하는주식담보제공계약해제/, doc: true, summary: '최대주주 주식 담보 때문에 최대주주가 바뀔 수 있던 상황이 해소됐어요.', points: [] },
  주식담보계약: { re: /최대주주변경을수반하는주식담보제공계약체결/, doc: true, summary: '최대주주가 주식을 담보로 맡기고 돈을 빌렸어요.', points: ['지금 당장 최대주주가 바뀌는 건 아니에요. 돈을 못 갚아 담보가 처분되면 바뀔 수 있어요.'] },
  최대주주변경: { re: /(^|\])최대주주변경$/, doc: true, summary: '회사의 최대주주(가장 많은 주식을 가진 주주)가 바뀌었어요.', points: [] },
}

/** 상세 화면 용어 풀이 (유형별) */
const MAJOR: [string, string] = ['최대주주', '본인과 가족·계열사 등 특수관계인을 합쳐 회사 주식을 가장 많이 가진 주주예요. 보통 회사 경영권을 쥐고 있어요.']
export const TERMS: Record<string, [string, string][]> = {
  유상증자: [
    ['유상증자', '회사가 새 주식을 찍어 팔고, 그 돈으로 자금을 모으는 거예요.'],
    ['희석', '주식 수가 늘어나 기존 주주 1주가 차지하는 몫이 작아지는 거예요.'],
    ['제3자배정', '기존 주주가 아닌 특정 투자자에게만 새 주식을 파는 방식이에요.'],
  ],
  전환사채: [
    ['전환사채(CB)', '돈을 빌리면서 발행하는 채권인데, 정해진 가격에 주식으로 바꿀 수 있는 권리가 붙어 있어요.'],
    ['전환가액', '채권을 주식으로 바꿀 때 적용되는 1주당 가격이에요.'],
    ['표면이자율 / 만기이자율', '표면이자율은 채권에 적힌 이자율, 만기이자율은 주식으로 바꾸지 않고 만기까지 들고 있으면 받는 수익률이에요.'],
    ['사모', '여러 사람에게 공개 모집하지 않고 소수의 특정 투자자에게만 파는 거예요.'],
  ],
  자기주식취득: [
    ['자기주식(자사주)', '회사가 가지고 있는 자기 회사 주식이에요.'],
    ['장내 매수', '증권시장에서 다른 투자자들과 똑같이 주식을 사는 거예요.'],
  ],
  자기주식처분: [
    ['자기주식(자사주)', '회사가 가지고 있는 자기 회사 주식이에요.'],
    ['시간외 대량매매(블록딜)', '정규 거래 시간이 아닐 때 정해진 상대에게 주식을 한꺼번에 넘기는 거래예요.'],
  ],
  공급계약: [
    ['단일판매·공급계약', '한 건의 판매·공급 계약 금액이 최근 매출액 대비 일정 비율을 넘으면 알려야 하는 공시예요.'],
    ['매출액 대비 비율', '계약 금액을 최근 1년 매출액으로 나눈 값이에요. 클수록 실적에 주는 영향이 커요.'],
  ],
  최대주주변경: [MAJOR],
  지분매각계약: [MAJOR, ['주식양수도계약', '주식을 넘기고(양도) 넘겨받는(양수) 사고팔기 계약이에요.']],
  지분매각취소: [MAJOR, ['주식양수도계약', '주식을 넘기고(양도) 넘겨받는(양수) 사고팔기 계약이에요.']],
  주식담보계약: [
    MAJOR,
    ['주식담보대출', '가진 주식을 금융회사에 맡기고 돈을 빌리는 거예요.'],
    ['반대매매', '빌린 돈을 못 갚거나 주가가 많이 떨어지면 금융회사가 맡아 둔 주식을 팔아버리는 거예요.'],
  ],
  주식담보해제: [MAJOR, ['주식담보대출', '가진 주식을 금융회사에 맡기고 돈을 빌리는 거예요.']],
}

/** 상세 화면 "원문 → 쉬운말" 비교용 원문 숫자. 라벨은 DART 양식 이름, 순서는 양식 순서. 숫자를 바꿔 말하는 유형만 */
const RAW: Record<string, [string, string][]> = {
  유상증자: [['nstk_ostk_cnt', '신주의 종류와 수 - 보통주식(주)'], ['nstk_estk_cnt', '신주의 종류와 수 - 기타주식(주)'],
    ['fdpp_fclt', '자금조달의 목적 - 시설자금(원)'], ['fdpp_bsninh', '자금조달의 목적 - 영업양수자금(원)'], ['fdpp_op', '자금조달의 목적 - 운영자금(원)'],
    ['fdpp_dtrp', '자금조달의 목적 - 채무상환자금(원)'], ['fdpp_ocsa', '자금조달의 목적 - 타법인 증권 취득자금(원)'], ['fdpp_etc', '자금조달의 목적 - 기타자금(원)']],
  전환사채: [['bd_fta', '사채의 권면총액(원)'], ['cv_prc', '전환가액(원/주)'], ['cvisstk_cnt', '전환에 따라 발행할 주식수']],
  자기주식취득: [['aqpln_stk_ostk', '취득예정주식 - 보통주식(주)'], ['aqpln_prc_ostk', '취득예정금액 - 보통주식(원)']],
  자기주식처분: [['dppln_stk_ostk', '처분예정주식 - 보통주식(주)'], ['dppln_prc_ostk', '처분예정금액 - 보통주식(원)']],
  공급계약: [['amount', '계약금액(원)'], ['sales', '최근매출액(원)'], ['ratio', '매출액대비(%)']],
  지분매각계약: [['amount', '양수도대금(원)']],
  주식담보계약: [['debt', '채무(차입)금액 총액(원)']],
}
export const rawOf = (type: string, row: DartRow | null): [string, string][] =>
  row ? (RAW[type] ?? []).filter(([k]) => num(row[k]) !== null).map(([k, label]) => [label, row[k]!.trim()]) : []

export const FIX_TERM: [string, string] = ['정정 공시', '이미 낸 공시의 내용을 고쳐서 다시 낸 공시예요.']

/** 보고서명 → 유형 (없으면 null). 철회·자회사 공시는 설명이 달라 제외 */
export const typeOf = (reportNm: string) => {
  const name = reportNm.replace(/\s/g, '')
  if (/철회|종속회사|자회사/.test(name)) return null
  return Object.keys(TYPE_INFO).find(t => TYPE_INFO[t]!.re.test(name)) ?? null
}

/** 정형 데이터가 있으면 숫자 넣은 문장, 없으면 유형 기본 설명. 정정 공시면 안내(와 고친 이유)를 맨 앞에 */
export const toEasy = (type: string, row: DartRow | null, reportNm = ''): Easy => {
  const build = BUILDERS[type]
  const easy = row && build ? build(row) : { summary: TYPE_INFO[type]!.summary, points: [...TYPE_INFO[type]!.points] }
  if (reportNm.includes('정정')) {
    const why = text(row?.fix_reason)
    // 정정하면서 숫자가 전부 "-"가 된 경우: 철회·취소인데 본문에 그렇게 안 쓴 경우가 있어 "발행해요" 같은 기본 설명은 틀림
    const noNumbers = row && Object.entries(row).every(([k, v]) => k === 'fix_reason' || num(v) === null)
    if (why && noNumbers && easy.summary === TYPE_INFO[type]!.summary) {
      easy.summary = '정정하면서 주요 숫자가 모두 지워졌어요. 철회나 취소일 수 있으니 고친 이유를 확인해 보세요.'
    }
    easy.points.unshift('이전에 낸 공시 내용을 고친 정정 공시예요.', ...(why ? [`고친 이유: ${cut(why)}`] : []))
  }
  return easy
}
