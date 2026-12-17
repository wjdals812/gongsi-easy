// 검색엔진용 페이지 목록: 첫 화면 + 모든 공시 상세 + 종목 화면. DB만 읽는다
// ponytail: 한 파일 최대 5만 개. 공시가 그보다 많아지면 sitemap 색인 파일로 나눈다

// 요청 주소(Host)는 프록시·dev에서 달라질 수 있어 배포 주소를 고정 (public/robots.txt와 같게)
const origin = 'https://gongsi-easy.jm-labs.workers.dev'

export default defineCachedEventHandler(async (event) => {
  const d = await db()
  const docs = await d.prepare('SELECT rcept_no, filed_at FROM disclosures ORDER BY filed_at DESC LIMIT 45000').all() as Pick<Saved, 'rcept_no' | 'filed_at'>[]
  const stocks = await d.prepare('SELECT stock_code, MAX(filed_at) AS filed_at FROM disclosures WHERE stock_code != \'\' GROUP BY stock_code').all() as Pick<Saved, 'stock_code' | 'filed_at'>[]

  const day = (s: string) => s.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')
  const url = (path: string, filed?: string) => `<url><loc>${origin}${path}</loc>${filed ? `<lastmod>${day(filed)}</lastmod>` : ''}</url>`

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + [url('/'), ...docs.map(r => url(`/d/${r.rcept_no}`, r.filed_at)), ...stocks.map(r => url(`/stock/${r.stock_code}`, r.filed_at))].join('\n')
    + '\n</urlset>\n'
}, { maxAge: 3600 })
