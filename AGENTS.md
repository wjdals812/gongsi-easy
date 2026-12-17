# AGENTS.md

Claude Code와 Cursor AI가 함께 읽는 공통 규칙. 프로젝트 설명은 README.md 참고.

## 협업 방식

- 작업 시작 전 `HANDOFF.md`를 읽고, 끝나면 갱신한다 (한 일 / 다음 할 일 / 건드리지 말 파일).
- 상대가 "진행 중"으로 적어 둔 파일은 수정하지 않는다.
- 한 단계가 끝나면 커밋한다. 커밋 메시지는 한국어 한 줄, 무엇을 왜 바꿨는지 (예: `유상증자 정정 공시를 원문 코드로 파싱`).
- 역할: Claude = 계획·여러 파일 작업·리뷰·커밋 / Cursor = 열린 파일 수정·UI 손질. 사용자가 다르게 지시하면 그대로 따른다.

## 코드 원칙

- 숫자(금액·비율·날짜·주식 수)는 LLM이 만들지 않는다. DART 정형 API나 원문 파싱 값만 쓴다.
- 투자 권유 표현("사라/팔라", "호재/악재") 금지. 정보 제공만.
- 쉬운말은 해요체, 짧은 문장. 예: `새 주식 3,888,528주를 찍어 120억원을 모아요.`
- 값을 못 읽으면 지어내지 말고 유형별 기본 설명 + 원문 링크로 대체한다.
- 원문 파싱: 거래소 공시(HTML 표)는 라벨 기준 `DOC_FIELDS`, 주요사항보고서(DART XML)는 `ACODE`/`AUNIT` 코드 기준 `DOC_CODES`.
- 의존성 추가는 사용자 확인 후. 지금은 `nuxt`, `vue`뿐이다.

## 구조

- `server/utils/dart.ts` — DART API 호출
- `server/utils/doc.ts` — 공시 원문 파싱
- `server/utils/easy.ts` — 유형별 쉬운말 생성, 용어 풀이(`TERMS`)
- `server/utils/db.ts` — 테이블 정의, 저장 행 → 화면용(`toItem`)
- `server/utils/collect.ts` — DART 수집 → DB 저장
- `server/tasks/collect.ts` — 10분마다 수집 (크론)
- `server/api/` — 피드(`disclosures.get.ts`), 상세(`disclosures/[rcept_no]`), 종목(`stock/[code]`)
- `server/routes/sitemap.xml.ts`, `public/robots.txt` — 검색엔진용
- `app/app.vue` — 공통 스타일(`:root` 디자인 변수)·기본 메타, `app/pages/` — 피드·상세(`d/`)·종목(`stock/`) 화면
- `test/easy.ts` — 쉬운말·파싱 테스트

## 배포 환경 (Cloudflare Workers + D1)

로컬 dev(Node + SQLite)에서는 되는데 운영에서만 깨지는 것들. 서버 코드를 고칠 때 지킨다.

- SQL 실행(`exec`)은 한 줄에 한 문장. 여러 줄 `CREATE TABLE`은 D1에서 실패한다 (`server/utils/db.ts` 참고)
- DART 요청에는 `User-Agent` 헤더 필수. 없으면 DART가 오류 페이지로 돌려보낸다 (`server/utils/dart.ts`의 `headers`)
- 실행 1번에 외부 호출 50번까지(무료 플랜). DART 호출을 늘리는 코드는 `CALL_BUDGET`(`server/utils/collect.ts`) 안에서 셈한다
- 배포(`npm run deploy`)는 사용자가 요청할 때만

## 확인

- 로직을 바꾸면 `npm test` 실행 후 통과를 확인하고 커밋한다.
- 서버 코드나 `nuxt.config.ts`를 바꾸면 `nuxt build`도 통과하는지 본다 (dev에서는 안 보이는 빌드 오류가 있었다).
- `.env`(DART 키)는 커밋하지 않는다.
