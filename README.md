# 공시 쉬운말 번역기

DART 공시를 누구나 이해할 수 있는 쉬운 말로 풀어주는 서비스.

## 원칙

- **숫자는 LLM에 맡기지 않는다.** 금액·비율·날짜는 DART 정형 API 값을 그대로 쓰고, LLM은 문장 다듬기만 한다.
- **투자 추천이 아니라 정보 제공.** "사라/팔라"는 표현을 쓰지 않는다.
- **조회 시 LLM 호출 없음.** 공시 1건당 1회 번역 후 DB에 저장해 재사용한다.

## 흐름

```
[정기 실행 10분마다]
  DART list.json 신규 공시 조회
   → 화이트리스트 유형만 선별
   → 정형 API로 숫자 필드 조회
   → LLM으로 쉬운말 생성
   → DB 저장

[화면] DB 읽기만
```

## 1차 대상 공시 유형

| 유형 | 쉬운말 예시 |
|---|---|
| 유상증자 결정 | 주식을 새로 찍어 돈을 모아요. 기존 주주 몫이 묽어질 수 있어요. |
| 전환사채(CB) 발행 | 지금은 빚이지만 나중에 주식으로 바뀔 수 있는 채권이에요. |
| 자기주식 취득·처분 | 회사가 자기 주식을 사들이거나 팔아요. |
| 단일판매·공급계약 | 큰 계약을 땄어요. 매출 대비 몇 %인지가 핵심이에요. |
| 최대주주 변경 | 회사의 주인이 바뀌어요. |

나머지 유형은 DART 원문 링크만 노출.

## 스택

| 역할 | 선택 |
|---|---|
| 프레임워크 | Nuxt 4 (`server/api`로 키 보호) |
| 정기 실행 | Nitro scheduled task 또는 GitHub Actions cron |
| DB | SQLite 계열 (Turso / Cloudflare D1) |
| LLM | Claude Haiku 계열 |
| 배포 | Vercel 또는 Cloudflare Pages |

## 화면

| 경로 | 내용 |
|---|---|
| `/` | 최신 공시 피드 |
| `/stock/[code]` | 종목별 공시 |
| `/d/[rcept_no]` | 공시 상세 (쉬운말 · 핵심 숫자 · 용어 풀이 · 원문 링크) |

## DB

```
disclosures
  rcept_no (PK) · corp_code · corp_name · stock_code
  report_type · filed_at · raw_json · easy_text · created_at
```

## 나중에

| 기능 | 시점 |
|---|---|
| 관심 종목 알림 | 실사용자가 생긴 뒤 |
| 로그인 | 알림 붙일 때 |
| 전 공시 유형 | 1차 5개 유형 반응 확인 후 |

## 개발

```bash
npm install
# .env 에 NUXT_DART_API_KEY=발급받은키  (https://opendart.fss.or.kr 에서 발급)
npm run dev
```
