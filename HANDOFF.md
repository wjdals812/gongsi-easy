# HANDOFF

작업을 넘길 때마다 갱신한다. 최신 내용이 위로.

## 현재 상태

- 마지막 작업자: Claude
- 마지막 커밋: `4521bfc` Claude·Cursor 협업용 공통 규칙과 인수인계 메모 추가
- 진행 중 (건드리지 말 것): 없음
- 구현된 것: 날짜별 공시 피드(`/`), DART 조회 + 7개 유형 원문 파싱, 문장 틀 기반 쉬운말, 10분 캐시, DB 저장, 10분마다 정기 수집
- 아직 없는 것: LLM 문장 다듬기, 종목 화면, 배포
- 화면 구조: `app/app.vue`(공통 스타일 + `<NuxtPage />`), `app/pages/index.vue`(피드), `app/pages/d/[rcept_no].vue`(상세)
- 피드 API는 DB만 읽는다. 단, 한 건도 없는 날짜(지난 날짜 처음 열람)는 그 자리에서 수집

## 다음 할 일

README의 흐름(정기 수집 → DB 저장 → 화면은 DB 읽기만)과 지금 코드(요청마다 DART 직접 조회) 사이의 빈칸 순서. 위에서부터.

1. [x] **DB 저장** — Claude 완료
   - `server/utils/db.ts`(테이블), `server/utils/collect.ts`(수집·저장), API는 DB에서 읽음
   - 3·4번 화면은 `db()`로 `disclosures`를 읽고, 쉬운말은 `toEasy(report_type, JSON.parse(raw_json), report_nm)`
2. [x] **정기 수집** — Claude 완료
   - `server/tasks/collect.ts`: 10분마다 오늘(KST) 수집, 자정 직후 1시간은 어제 것도. dev에서 수동 실행: `/_nitro/tasks/collect`
   - 배포처가 Nitro scheduled task를 지원하는지 5번에서 확인 (안 되면 키로 보호한 수집 API를 만들어 GitHub Actions cron으로 호출. `/_nitro/tasks`는 dev 전용)
3. [x] **공시 상세 화면 `/d/[rcept_no]`** — Claude 완료
   - API `/api/disclosures/[rcept_no]`(없으면 404), 쉬운말 · 핵심 내용 · 용어 풀이(`easy.ts`의 `TERMS`) · 원문 링크. 피드 카드 요약을 누르면 이동
4. [ ] **종목별 화면 `/stock/[code]`** — 담당: Cursor
   - API는 `server/api/disclosures.get.ts`처럼 `db()`로 `stock_code = ?` 조회 후 `rows.map(toItem)`
   - 화면은 `app/pages/index.vue` 카드 마크업 재사용, 스타일은 `app/app.vue`에 이미 있음
   - 종목 공시는 DB에 수집된 날짜 것만 나온다 (종목별로 DART를 따로 조회하지 않음)
5. [ ] **배포** — 담당: Claude, 사용자 결정 필요
   - Vercel / Cloudflare Pages 중 선택, DB(Turso / D1) 함께 결정
6. [ ] **LLM 문장 다듬기 (선택)** — 담당: Claude, 사용자 결정 필요
   - 지금 문장 틀로 충분하면 생략. 할 경우 숫자는 틀 그대로 두고 문장만, 공시 1건당 1회 후 DB 저장

작은 것 (틈날 때):
- [ ] 자기주식 장내 매도 처분 코드 확인 후 `DOC_CODES`에 추가 (`server/utils/doc.ts`의 `ponytail:` 주석)
- [ ] 무상증자 등 새 유형 추가 여부 — README "나중에": 1차 유형 반응 확인 후

## 기록

### 2026-12-17 · Claude
- 3번 상세 화면 완료. 화면을 `pages/` 구조로 나눔. 테스트에 "모든 유형에 용어 풀이 있음" 검사 추가
- 2번 정기 수집 완료. 수동 실행으로 오늘 4건 재수집, 12/10 처음 열람 시 58건 즉석 수집 확인
- 1번 DB 저장 완료. 실제 DART로 확인: 12/16 공시 47건 저장, 다시 불러오면 DB에서 같은 47건
- 다음 할 일 정리 (DB → 정기 수집 → 화면 → 배포)
- 협업용 `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md` 추가
