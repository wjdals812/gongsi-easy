# HANDOFF

작업을 넘길 때마다 갱신한다. 최신 내용이 위로.

## 배포

- 주소: **https://gongsi-easy.jm-labs.workers.dev** (누구나 접속 가능)
- 구성: Cloudflare Workers + D1 `gongsi-easy`, 10분마다 수집 크론
- 배포 방법: `npm run deploy` — **사용자가 요청할 때만** 실행. 배포 후 위 주소에서 바꾼 화면·API를 직접 열어 확인
- 로컬 dev와 운영이 다른 점은 `AGENTS.md` "배포 환경" 참고

## 현재 상태

- 마지막 작업자: Claude
- 마지막 커밋: `de76837` 화면 손질과 종목 검색창, 공시 원문 숫자 표 (배포됨)
- 진행 중 (건드리지 말 것): 없음
- 구현된 것: 날짜별 공시 피드(`/`), DART 조회 + 7개 유형 원문 파싱, 문장 틀 기반 쉬운말, 10분 캐시, DB 저장, 10분마다 정기 수집, 상세·종목 화면, Cloudflare 배포, 토스 스타일 공통 디자인, 검색 노출(구글·네이버 등록), 방문 분석
- 아직 없는 것: LLM 문장 다듬기
- 화면 구조: `app/app.vue`(공통 스타일·디자인 변수·기본 메타·분석 스크립트 + `<NuxtPage />`), `app/pages/index.vue`(피드), `app/pages/d/[rcept_no].vue`(상세), `app/pages/stock/[code].vue`(종목)
- `app.vue`의 `meta`(구글·네이버 확인 태그)와 `script`(Cloudflare Web Analytics)는 지우지 말 것
- 피드 API는 DB만 읽는다. 단 지난 날짜는 다 모을 때까지(`collected_days`) 열 때마다 이어서 수집, 오늘은 0건일 때만
- 수집은 실행 1번에 DART 호출 45번까지(`CALL_BUDGET`, Cloudflare 무료 50번 제한). 남은 건 다음 실행에서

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
4. [x] **종목별 화면 `/stock/[code]`** — Cursor 완료
   - API `server/api/stock/[code].get.ts`: `stock_code = ?` 후 `rows.map(toItem)`. DART 재조회 없음
   - 피드 회사명·상세 종목코드에서 이동. 카드는 피드와 같고 날짜만 추가. `disclosures_stock_code` 인덱스
5. [x] **배포** — Claude 완료 (Cloudflare Workers + D1)
   - 로컬은 node:sqlite, 운영 빌드(`$production`)만 D1. 설정 `wrangler.jsonc` (크론은 `nuxt.config.ts`와 같은 식으로 직접 적어야 함)
   - 주의: D1 exec는 한 줄에 한 문장 → `db.ts` 테이블 정의는 한 줄씩. DART는 User-Agent 없으면 막음 → `dart.ts`에서 붙임
   - 주의: `nuxt build`가 pages + unctx 문제로 실패해서 `nuxt.config.ts`의 `vite.$server` 설정으로 우회 중
   - DART 키는 Cloudflare 비밀값 `NUXT_DART_API_KEY`
7. [x] **디자인: 토스처럼 깔끔하게** — 사용자 요청
   - [x] 공통 스타일 — Claude 완료. `app/app.vue`의 `:root` 변수(색·둥글기)와 공통 클래스. 폰트 Pretendard(CDN)
   - [x] 화면별 손질 — Claude 완료 (Cursor 한도 문제로 사용자가 넘김). 앞으로 화면을 고칠 때 규칙:
     - 색·둥글기는 직접 적지 말고 `var(--blue)`, `var(--radius)` 등 `app.vue` 변수만 쓴다. 새 값이 필요하면 `:root`에 추가
     - 화면 전용 스타일은 각 페이지의 `<style scoped>`에. 세 화면이 같이 쓰는 건 `app.vue`
     - 한 것: 링크 끝 `→` 뺌, 상세 머리(배지·회사명·종목코드·날짜 한 줄 → 쉬운말 제목 → 원문 숫자 표), 원문은 파란 버튼, 종목 화면 카드는 회사명 대신 날짜
     - 끝나면 `npm test`, `nuxt build` 통과 확인 후 커밋
8. [x] **검색 노출** — 사용자 요청
   - [x] 코드 — Claude 완료. 화면마다 `useSeoMeta`(제목·설명·링크 미리보기), 기본값은 `app.vue`. 공시 없는 상세·종목은 `noindex`
   - [x] `server/routes/sitemap.xml.ts`(DB의 상세·종목 주소, 1시간 캐시), `public/robots.txt`. 배포 주소가 두 곳에 고정
   - [x] 구글 서치 콘솔·네이버 서치어드바이저 등록, 소유 확인, sitemap 제출 — 사용자 완료 (2026-12-17)
     - 확인 태그는 `app.vue`의 `meta`. **지우면 소유 확인이 풀린다**
     - 남은 일: 며칠 뒤 수집 상태 확인 (구글 sitemap 처음엔 "가져올 수 없음", 사이트 응답은 정상 확인함)
   - 화면을 고칠 때: 페이지의 `useSeoMeta`는 지우지 말 것
9. [x] **방문 분석** — Claude 완료. Cloudflare Web Analytics(쿠키 없음), 대시보드 → 웹 분석에서 확인
10. [ ] **알리기와 반응 모으기** — 사용자
   - [x] 토스증권 GS건설 커뮤니티에 소개글 올림 (2026-12-17, GS건설 공급계약 상세 링크)
   - [ ] 반응 보고 클리앙 주식한당에 소개글 (초안은 대화에서 작성함)
   - 댓글·방문 반응을 보고 6번(문장 다듬기)과 새 유형 추가 여부를 정한다
11. [x] **종목 검색** — 사용자 요청
   - 이유: 지금은 피드에서 회사명을 눌러야만 종목 화면에 갈 수 있다. 토스·검색으로 오는 사람은 특정 종목을 찾으러 온다
   - [x] API — Claude 완료. `GET /api/search?q=삼성` (회사명 일부 또는 종목코드, 30자까지)
     - 응답: `[{ corp_name, stock_code, count, last_filed }]` 최대 20개. 이름·코드가 정확히 같은 것 먼저, 그다음 공시 많은 순
     - `q`가 비면 `[]`. DART 호출 없음, DB만 읽음
   - [x] 검색창 — Claude 완료 (`index.vue`). 피드 위쪽, 입력이 멈추고 0.2초 뒤 검색, Enter는 첫 결과로, 결과를 누르면 `/stock/[code]`. 결과 없으면 "아직 모인 공시가 없어요"
   - 범위: 공시가 모인 회사만. 상장사 전체 검색(DART 회사 목록 파일)은 필요해지면
6. [ ] **LLM 문장 다듬기 (선택)** — 담당: Claude, 사용자 결정 필요
   - 지금 문장 틀로 충분하면 생략. 할 경우 숫자는 틀 그대로 두고 문장만, 공시 1건당 1회 후 DB 저장

작은 것 (틈날 때):
- [x] 자기주식 장내 매도 처분 코드 `SEL_MTH_MRK` 추가 — Claude 완료
- [ ] 무상증자 등 새 유형 추가 여부 — README "나중에": 1차 유형 반응 확인 후

## 기록

### 2026-12-18 · Claude
- 11번 종목 검색 API (`server/api/search.get.ts`). dev에서 확인: `gs`·`0063` → GS건설, `%`·`_`는 글자 그대로 찾아 결과 없음, 빈 검색어 `[]`. `npm test`, `nuxt build` 통과. 배포 후 운영에서 `키움` → 키움증권, `삼성` → 삼성물산·삼성바이오로직스 확인 (`cd96cba`)
- 7번 화면별 손질 + 11번 검색창 (`de76837`, 배포): Cursor 한도 문제로 사용자가 Claude에게 넘김. 제목 줄바꿈(`text-wrap`)도. 운영에서 검색창, GS건설 상세의 원문 표(1,208,833,248,000 등) 확인
- 검색 결과에서 검색어와 겹치는 글자를 파란색으로 (사용자 요청)
- 상세 화면 원문 숫자 표 (사용자 요청): 쉬운말 제목 아래, 다른 섹션과 같은 카드 안에 DART 서류처럼 각진 표(`--line-strong`, `--cell`)로 양식 이름과 저장된 문자열 그대로. `easy.ts`의 `rawOf`(유형별 라벨 `RAW`), 상세 API `raw` 필드. 숫자를 바꿔 말하는 7개 유형만, 값 없으면 예전처럼 제목만. 테스트 추가
- 참고: 이 PC의 nvm 기본이 node v12로 바뀌어 있으면 dev·테스트가 안 뜬다. node 24(`v24.14.1`)로 실행 (22.14는 `npm test`의 `.ts` 실행이 안 됨)
- 사고: node v12의 npm으로 이 폴더에서 설치가 돌아 `node_modules`가 깨졌었다(`rolldown` 없음). 오래 켜 둔 dev 서버를 끄고 node 24로 `npm ci` 해서 복구. **이 프로젝트에서 npm은 node 24로만**

### 2026-12-17 (오후) · Claude
- 7번 디자인 공통 스타일 (`5cdc6b8`): 바탕 회색 + 흰 카드(둥글기 20px), 강조색 파랑 `#3182f6`, 글자색 3단계, Pretendard. 클래스 이름은 그대로라 화면 마크업 변경 없음. 화면별 손질은 Cursor에게 넘김 (Cursor 무료 한도 소진으로 대기 중)
- 8번 검색 노출 (`0f4648b`~`0abe9dd`): 화면별 제목·설명·미리보기, sitemap(운영 195개 주소), robots.txt. 구글·네이버 소유 확인 태그 추가 → 사용자가 등록·sitemap 제출, 구글 sitemap "성공"
- 버그 (`0ea2bdc`): 공시 직후엔 DART 원문이 아직 없어(014, 1시간 넘게도) "값 없음"으로 저장되고 다시 안 읽던 문제. `dartDoc`가 DART 오류 응답이면 던지게 → collect가 저장 안 하고 다음 수집에 재시도. 테스트 추가. 운영 D1에서 12/17 값 없는 행 15건 지우고 재수집 → 키움증권 "100,000주를 224억원어치" 정상, 값 없음 0건
- 9번 방문 분석 (`ae6d0d2`): Cloudflare Web Analytics 스크립트, 첫 화면·상세·종목에 들어간 것 확인
- 버그 (`76b07c4`): 날짜·종목을 바꿔 불러오는 동안 이전 목록이 안내 문구 아래 함께 보이던 문제 → 목록을 `v-else`로
- 10번: 사용자가 토스증권 GS건설 커뮤니티에 소개글 올림
- README 포트폴리오용으로 정리 (`43f32d0`): 배포 링크, 실제 동작(문장 틀) 기준 설명, "풀어 본 문제". 커밋 기록 전체에 DART 키 없음 확인 후 GitHub 저장소 **공개**로 전환, About 설명·웹사이트·주제 태그 설정 (gh)
- 이제 저장소가 공개라 커밋·HANDOFF 내용은 누구나 볼 수 있다. 비밀값·개인 정보는 적지 말 것

### 2026-12-17 · Claude
- 장내 매도 코드: 2024~2026 처분결정 1,528건 중 장내 매도 3건 원문 확인 → 모두 `SEL_MTH_MRK`, 정형 API 값과 일치. 테스트 추가
- 4번 리뷰: 종목코드 검사가 숫자 6자리만 받아 영문 섞인 코드(`0117P0` 피스피스스튜디오)가 400 → `[0-9A-Z]{6}`으로 수정
- 5번 배포 완료. 실제 서버에서 12/16 47건, 12/09 48건 상한 안에서 이어 수집 후 완료 기록 확인. 피드·상세·종목 화면 200
- 수집 목록 조회를 주요사항보고(B)·거래소공시(I)로 좁힘 (12/08·10·16 실측: 대상 누락 0, 쪽수 16→13, 11→5, 6→3)

### 2026-12-17 · Cursor
- 4번 종목 화면 완료. `/api/stock/123010`에서 MSDI 7건(날짜 내림차순), 없는 코드는 빈 목록, 6자리 아니면 400. 화면에서 회사명 → 종목 → 상세 → 종목코드, 유형 필터 확인
- 테스트 `npm test` 통과

### 2026-12-17 · Claude
- 3번 상세 화면 완료. 화면을 `pages/` 구조로 나눔. 테스트에 "모든 유형에 용어 풀이 있음" 검사 추가
- 2번 정기 수집 완료. 수동 실행으로 오늘 4건 재수집, 12/10 처음 열람 시 58건 즉석 수집 확인
- 1번 DB 저장 완료. 실제 DART로 확인: 12/16 공시 47건 저장, 다시 불러오면 DB에서 같은 47건
- 다음 할 일 정리 (DB → 정기 수집 → 화면 → 배포)
- 협업용 `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md` 추가
