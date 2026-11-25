# Portfolio Visualizer

미국 ETF 포트폴리오 백테스팅 및 분석 사이트

ETF 조합의 과거 성과·위험 지표 확인, AI 분석, 미국 시가총액 순위까지 한곳에서 확인 가능

**데모**: https://portfolio-visualizer-tanstack.vercel.app · 「가입 없이 시작하기」로 바로 체험 가능

| 백테스트 결과 | 포트폴리오 상세 |
| --- | --- |
| ![백테스트 결과](docs/images/backtest.png) | ![포트폴리오 상세](docs/images/portfolio-detail.png) |
| **AI 분석** | **시장 트리맵** |
| ![AI 분석](docs/images/ai-analysis.png) | ![시장 트리맵](docs/images/market-treemap.png) |

## 주요 기능

- 대시보드
  - 저장한 포트폴리오, VTI·QQQ 벤치마크 누적 수익률 비교, 시장 현황 표기
  - 추천 포트폴리오로 바로 백테스트 시작 가능
- 백테스트
  - ETF 최대 10개·비중, 기간, 리밸런싱 주기(월·분기·반기·연) 설정 후 월별 시뮬레이션
  - CAGR·MDD·변동성·샤프 등 성과 지표 확인, 저장 및 CSV 내보내기
- 포트폴리오 상세
  - 낙폭 구간, 연·월 수익률, 롤링 수익률·변동성, 종목 상관 행렬, 시장 민감도(베타·알파)
  - 받은 배당, 구성 들여다보기(섹터·주요 보유 종목)
  - AI 분석: 지표·낙폭·섹터·벤치마크 비교를 바탕으로 해설
- ETF 상세
  - 개별 ETF의 상장 이후 성과와 구성
- 시장 분석
  - 미국 시가총액 상위 순위·트리맵, 순위 변동·HOT 종목, 거래 동향(회전율 변화·모멘텀)

## 구조

```mermaid
flowchart LR
  Y[Yahoo Finance] --> B[portfolio-visualizer-batch<br/>ETF 가격·구성·벤치마크<br/>매일 00:00 UTC]
  Y --> C[portfolio-visualizer-cap-tracker<br/>미국 시가총액 순위·일별 가격<br/>평일 23:30 UTC]
  B --> DB[(Supabase PostgreSQL)]
  C --> DB
  U[사용자] --> A[portfolio-visualizer-tanstack<br/>TanStack Start · Vercel]
  A <--> DB
  A <--> G[Gemini API]
```

- 앱 외에 데이터 수집 저장소 2개가 따로 존재 (Python, GitHub Actions 예약 실행)
  - [portfolio-visualizer-batch](https://github.com/kth9192/portfolio-visualizer-batch): ETF 가격·구성·벤치마크 수집
  - [portfolio-visualizer-cap-tracker](https://github.com/kth9192/portfolio-visualizer-cap-tracker): 미국 시가총액 상위 종목 수집
- 앱은 수집 데이터를 읽기만 하고, 계정·포트폴리오·AI 분석 결과만 저장
- 분리 이유
  - 수집은 Python(yfinance)이 편하고 앱과 실행 주기가 달라 앱과 분리
  - 시가총액 수집까지 한 배치에 넣으면 실행 시간이 길어져 문제가 생길 수 있어 저장소를 나눔

## 기술 스택

| 영역        | 사용 기술                                                                    |
| ----------- | ---------------------------------------------------------------------------- |
| 프레임워크  | TanStack Start (SSR · 서버 함수), TanStack Router, React 19 + React Compiler |
| 데이터 패칭 | TanStack Query                                                               |
| UI          | Tailwind CSS 4, shadcn/ui (Radix · Base UI), lucide-react                    |
| 차트        | ApexCharts                                                                   |
| 폼·검증     | React Hook Form, Zod                                                         |
| 인증        | Better Auth (게스트 임시 계정)                                               |
| DB          | PostgreSQL (Supabase), Prisma ORM                                            |
| AI          | Google Gemini API                                                            |
| 데이터 수집 | Python, GitHub Actions 예약 실행 (별도 저장소 2개)                           |
| 테스트·품질 | Vitest, Testing Library, ESLint, Prettier, TypeScript                        |
| 배포        | Vercel                                                                       |

- 처음엔 Next.js로 만들었으나 TanStack 생태계(Start·Router·Query)를 학습해보기 위해 TanStack Start로 이관

## 계산 검증

- 기준 포트폴리오 7개를 [Portfolio Visualizer](https://www.portfoliovisualizer.com/backtest-portfolio)와 같은 조건(2017-01 ~ 2025-12, 배당 재투자)으로 대조
  - 차이는 CAGR 최대 0.05%p, MDD 최대 0.21%p, 변동성 최대 0.04%p
  - 같은 가격을 고정해 테스트로 유지(`src/lib/finance/pvReference.test.ts`)
- 정의가 다른 두 가지
  - 샤프 비율은 무위험 수익률 0 기준이라 단기국채 수익률을 빼는 PV보다 높게 나옴
  - 시작 달은 그달 말에 매수하므로, PV의 2017-01 시작이 앱의 2016-12 시작과 같음

## 설계에서 고민한 점

- 운용보수는 따로 빼지 않음
  - 수정 종가에 이미 반영돼 있어 빼면 이중 차감
- 분석은 월간 데이터 기준
  - 데이터를 일간으로 받고 적용하는 게 비용이 많이 들어 월간 위주로 진행
- 백테스트는 종결된 지난달까지만 계산
  - 끝나지 않은 이번 달이 CAGR·변동성 같은 연 환산 지표를 왜곡
  - 서버는 사용자 시간대를 몰라 가장 앞선 시간대(UTC+14) 기준 지난달로 제한
- AI 분석은 포트폴리오당 1번(수정하면 다시 가능), 서비스 전체 하루 상한 존재
  - 무료 등급이라 과금은 없지만 할당량이 소진되면 모든 사용자의 AI 분석이 멈춤
  - 상한은 무료 한도의 80%
- 현금 비중은 단기국채 ETF(BIL)로 대체
  - 비중 합 100% 미만을 현금으로 보면 고금리 기간 수익이 0으로 왜곡
  - 상장이 짧은 SGOV 대신 2007년부터 데이터가 있는 BIL 선택

## AI와 함께 개발한 방식

- 처음 프로토타입은 직접 개발하고, 이후 기능 확장·개선에 AI 에이전트(Claude Code)를 활용함
- 문서로 작업 방향 관리
  - AGENTS.md: 기본 작업 규칙(Claude·Codex 공용)
  - product.md: 제품 방향·범위
  - plan.md: 진행 중인 작업만
  - research.md: 현재 기준이 되는 값·근거·제약
  - done.md: 검증 결과·기각한 안처럼 커밋에 안 남는 기록. 끝난 작업을 다시 파고들지 않게 함
  - rules.md: 같은 실수 재발 방지
- 작업 통제
  - DB 스키마·데이터 삭제·인증·배포 설정처럼 되돌리기 어려운 작업은 계획을 먼저 쓰고 승인 후 착수
  - 문서·코드를 고치면 바뀐 내용의 근거를 검토한 기록을 남겨야 작업이 끝나도록 훅으로 강제
- 개발 방향은 직접 지정하고, 결과물을 검토해 재작업 지시
  - 예) 배당을 목표 비중 근사로 계산해 와서, 리밸런싱 사이 비중 변화가 빠진다는 이유로 실제 받은 금액 기준으로 재작업
  - 예) 백테스트 종료를 이번 달까지 열어 와서, 끝나지 않은 달이 CAGR·변동성을 왜곡해 지난달까지로 변경

## 한계

- 매매 수수료·세금 미반영
  - ETF 매매 수수료가 거의 0이라 결과 차이가 작다고 보고 화면 문구로 안내
- 월말 가격 기준 시뮬레이션이라 한 달 안의 등락은 MDD·변동성에 안 잡힘
- 데이터양을 통제하기 위해 고를 수 있는 ETF가 12개로 제한적 (VTI·VOO·QQQ·VXUS·SCHD·VNQ·BND·TLT·IEF·TIP·BIL·GLD)
- 섹터·보유 종목은 주식·리츠 ETF 6개(VTI·VOO·QQQ·VXUS·SCHD·VNQ)에만 있고 "현재 구성" 기준
  - 과거 구성 변화는 반영되지 않음
- 개인정보 취급 문제로 게스트 계정은 하루가 지나면 포트폴리오와 함께 삭제

## 로컬 실행

- 체험만 하려면 데모 사이트의 「가입 없이 시작하기」 이용

<details>
<summary>직접 띄워 보기</summary>

- 필요: Node.js 22 이상, pnpm, PostgreSQL(Supabase 권장), Gemini API 키(AI 분석 시)

### 1. 설치

```bash
pnpm install
```

### 2. 환경 변수

- 저장소 루트에 `.env.local` 생성 후 아래 값 입력

| 변수                                         | 필수 | 설명                                                                  |
| -------------------------------------------- | ---- | --------------------------------------------------------------------- |
| `DATABASE_URL`                               | ✅   | 앱용 PostgreSQL 연결 문자열                                           |
| `DIRECT_URL`                                 |      | Prisma CLI용 직결 연결 문자열. 없으면 `DATABASE_URL` 사용             |
| `BETTER_AUTH_SECRET`                         | ✅   | 세션 서명 키 (`openssl rand -base64 32` 등으로 생성)                  |
| `BETTER_AUTH_URL`                            | ✅   | `http://localhost:3000`                                               |
| `GEMINI_API_KEY`                             |      | AI 분석용. 없으면 AI 분석만 실패                                      |
| `AI_DAILY_LIMIT`                             |      | 하루 AI 분석 횟수 상한 (0 이상 정수, `0`은 중지). 없으면 AI 분석 차단 |
| `GOOGLE_CLIENT_ID`<br>`GOOGLE_CLIENT_SECRET` |      | 개발 환경 Google 로그인용. 없어도 게스트로 사용 가능                  |

- `DATABASE_URL`은 Supabase Transaction pooler(포트 `6543`), `DIRECT_URL`은 Session pooler(포트 `5432`) 주소 사용 — 세션 모드는 동시 연결 15개 한도라 앱이 금방 채운다
- Supabase 직결 호스트(`db.<ref>.supabase.co`)는 IPv6 전용이라 IPv6가 안 되는 네트워크에서는 쓸 수 없다

### 3. DB 준비

```bash
pnpm db:generate   # Prisma 클라이언트 생성
pnpm db:push       # 빈 DB일 때 스키마로 테이블 생성
```

- ETF 가격·시장 데이터는 수집 저장소가 적재
- 빈 DB라면 [portfolio-visualizer-batch](https://github.com/kth9192/portfolio-visualizer-batch), [portfolio-visualizer-cap-tracker](https://github.com/kth9192/portfolio-visualizer-cap-tracker)를 같은 DB로 한 번 실행

### 4. 실행

```bash
pnpm dev           # http://localhost:3000
```

- 포트는 3000 고정. `BETTER_AUTH_URL`과 다르면 로그아웃 요청이 출처 검사에서 거부됨

### 검사·빌드

```bash
pnpm check         # 타입 · 린트 · 디자인 규칙 · 테스트
pnpm build
```

</details>

## 더 읽을거리

- [제품 정의](docs/product.md): 제품 범위와 핵심 흐름
- [기술 기준과 확인된 제약](docs/research.md): 계산 정의·DB·AI 분석 등 「설계에서 고민한 점」의 상세 근거
- [결정 기록](docs/decisions.md): 무엇을 왜 정했고 어떤 안을 기각했는지
- [작업 규칙](AGENTS.md): AI 에이전트에게 준 규칙 원문
