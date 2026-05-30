# research.md — 코드베이스 지식 컨텍스트

> Next.js → TanStack Start 마이그레이션 기준으로 분석됨. Next 프로젝트를 원본으로 참조.

---

## 1. 프로젝트 개요

ETF 포트폴리오 백테스팅 및 AI 분석 플랫폼.

- 사용자가 ETF 자산을 조합해 포트폴리오를 구성
- 과거 가격 데이터 기반으로 월별 수익률 시뮬레이션
- 성과 지표(CAGR, MDD, 변동성, Sharpe)를 계산해 시각화
- Google Gemini를 통한 AI 포트폴리오 분석/채팅
- 미국 시장 분석 (시가총액 순위, 히트맵, 트리맵)

---

## 2. 폴더 구조

```
src/
├── routes/                         # TanStack Router 파일 기반 라우트
│   ├── __root.tsx                  # 루트 레이아웃 (QueryClient, 전역 스타일)
│   ├── login.tsx                   # 로그인 페이지
│   ├── _authenticated.tsx          # 인증 레이아웃 (미인증 시 /login 리다이렉트)
│   └── _authenticated/
│       ├── index.tsx               # 대시보드 (홈)
│       ├── backtesting/index.tsx   # 백테스팅 페이지
│       ├── market/index.tsx        # 시장 분석
│       ├── portfolio/index.tsx     # 포트폴리오 목록
│       └── portfolio/$id.tsx       # 포트폴리오 상세
│
├── lib/
│   ├── auth-client.ts              # Better Auth 클라이언트
│   ├── prisma.ts                   # Prisma 싱글톤 (pg Pool + PrismaPg 어댑터)
│   ├── riskCalculator.ts           # 리스크 계산 (연환산 수익률/변동성)
│   ├── utils.ts                    # 공통 유틸
│   ├── resource.ts                 # 공통 리소스 상수
│   ├── queryProvider.tsx           # React Query Provider
│   ├── data/
│   │   └── portfolioPreset.ts      # 포트폴리오 프리셋 6종
│   ├── server/                     # 서버 전용 (`.server.ts`)
│   │   ├── services.server.ts      # 서비스 팩토리 (createXxxService)
│   │   ├── portfolioService.server.ts
│   │   ├── etfService.server.ts
│   │   ├── benchmarkService.server.ts
│   │   ├── marketService.server.ts
│   │   ├── authGuestService.server.ts
│   │   ├── sessionFn.ts            # 세션 조회 서버 함수
│   │   ├── guestAuthFn.ts          # 게스트 로그인 서버 함수
│   │   └── functions/              # TanStack Router Server Functions
│   │       ├── portfolio.ts
│   │       ├── etf.ts
│   │       ├── backtesting.ts
│   │       ├── benchmark.ts
│   │       └── market.ts       # getMarketDataFn — stockRankings + trendingData 통합 반환
│   └── hooks/
│       ├── usePortfolioSimulationMonthly.ts  # 핵심 시뮬레이션 훅
│       ├── usePortfolioAgent.ts              # AI 분석 스트리밍 훅
│       ├── useMonthlySeries.ts
│       ├── useHorizontalScroll.ts
│       ├── mutation/
│       │   ├── useSavePortfolio.ts
│       │   └── useDeleteProtfolio.ts         # 낙관적 업데이트 포함
│       └── query/
│           ├── keys.ts
│           ├── useGetBacktestingData.ts
│           ├── useGetBacktestingMonthlyData.ts
│           ├── useGetPortfolios.ts
│           ├── useGetPortfolio.ts
│           ├── useGetEtfInfos.ts
│           ├── useGetBenchmarks.ts
│           ├── useGetTrends.ts
│           ├── usePostPortfoiloSave.ts
│           └── usePostGuestLogin.ts
│
├── interface/
│   ├── dto/                        # 데이터 전송 객체 타입
│   │   ├── api.ts, portfolio.ts, etf.ts
│   │   ├── market.ts, benchmark.ts, analyze.ts, risk.ts, auth.ts
│   ├── enum/
│   │   ├── rebanalceFrequency.ts
│   │   └── riskType.ts
│   └── schema/
│       └── portfolio.ts            # Zod 검증 스키마
│
├── components/
│   ├── ui/                         # shadcn 기반 기본 컴포넌트
│   ├── chart/                      # ApexCharts 래퍼 (lineChart, bubbleChart, heatMapChart, treeMapChart)
│   ├── market/                     # 시장 분석 컴포넌트
│   │   ├── cardTicker.tsx, raiseCard.tsx, lowerCard.tsx, hotCard.tsx
│   │   ├── capSortedTable.tsx, marketTrendTable.tsx
│   │   ├── usTreeMap.tsx           # 페이지에서 사용
│   │   └── usHeatMap.tsx           # 추후 사용 예정
│   ├── portfolio/                  # 포트폴리오 컴포넌트
│   │   ├── portfolioList.tsx
│   │   ├── portfolioListItem.tsx
│   │   └── aiAnalyzePanel.tsx      # AI 분석 패널 (portfolio/$id 미연결, 추후 사용)
│   ├── home/                       # 대시보드 전용 컴포넌트
│   ├── backtesting/                # 백테스팅 전용 컴포넌트
│   ├── calendar/, select/, dialog/, dropdown/, tooltip/, tag/, toast/
│   ├── button/googleLoginBtn.tsx
│   ├── spinner/customSpinner.tsx
│   ├── container/pageContainer.tsx
│   └── gnbSidebar.tsx              # GNB 사이드바
│
├── integrations/better-auth/
│   └── header-user.tsx             # 헤더 유저 정보
│
├── generated/prisma/               # Prisma 클라이언트 (자동 생성)
│   └── models/                     # 각 모델별 타입
│
├── router.tsx                      # 라우터 인스턴스
├── db.ts                           # DB 연결 설정
└── styles.css                      # 전역 스타일 (Tailwind CSS)
```

---

## 3. 라우팅 구조

TanStack Router 파일 기반 라우팅. `_authenticated` prefix로 인증 가드 구현.

| 라우트 | 파일 | 설명 |
|--------|------|------|
| `/login` | `routes/login.tsx` | 로그인 (게스트/이메일/Google) |
| `/` | `routes/_authenticated/index.tsx` | 대시보드 |
| `/backtesting` | `routes/_authenticated/backtesting/index.tsx` | 백테스팅 |
| `/market` | `routes/_authenticated/market/index.tsx` | 시장 분석 |
| `/portfolio` | `routes/_authenticated/portfolio/index.tsx` | 포트폴리오 목록 |
| `/portfolio/$id` | `routes/_authenticated/portfolio/$id.tsx` | 포트폴리오 상세 |

**인증 가드 패턴 (`_authenticated.tsx`):**
```typescript
beforeLoad: async () => {
  const session = await getSessionFn()
  if (!session) throw redirect({ to: '/login' })
  return { session }
}
```

---

## 4. 데이터베이스 스키마

### ETF 관련 테이블

**etf_infos** — ETF 마스터
- `symbol` (UNIQUE), `short_name`, `long_name`, `quote_type`, `exchange`, `currency`
- `category`, `fund_family`, `total_assets`, `expense_ratio`, `inception_date`

**etf_prices** — 일일 가격
- `symbol` + `date` (UNIQUE), `open/high/low/close/adj_close`, `volume`, `dividend`
- 인덱스: `date`, `symbol`, `symbol+date`

**etf_prices_monthly** — 월간 가격
- `symbol` + `year_month` (인덱스), 가격 필드 동일
- `year_month` 형식: `"2020-01"`

**etf_holdings** — ETF 보유 자산
- `etf_info_id`, `symbol`, `name`, `weight`

**etf_sector_weights** — ETF 섹터 비중
- `etf_info_id`, `symbol`, `sector`, `weight`

### 포트폴리오 관련 테이블

**portfolios**
- `id` (UUID), `name`, `description`, `initial_amount`, `user_id`

**portfolio_assets**
- `portfolio_id` + `symbol` (UNIQUE), `weight` (0~1), `shares`

**portfolio_settings**
- `portfolio_id` (UNIQUE), `start_date`, `end_date`
- `rebalance_frequency` (Enum: `monthly|quarterly|semiannually|annually`)

**portfolio_metrics**
- `portfolio_id` (UNIQUE)
- `total_return`, `cagr`, `mdd`, `volatility`, `sharp_ratio`, `final_amount`

### 인증 관련 테이블 (Better Auth)

**User** — `id`, `name`, `email`, `isGuest` (boolean), `guestExpiresAt` (date)

**Session**, **account**, **Verification**

### 시장 분석 테이블

**benchmark_data**, **analyze_ranking**, **analyze_data**, **market_comments**

---

## 5. 서버 서비스 레이어

파일명 컨벤션: `*.server.ts` (클라이언트 번들에 포함 안 됨)

**services.server.ts — 팩토리 함수:**
```typescript
createETFService()
createPortfolioService()
createBenchmarkService()
createAuthGuestService()
createMarketService()
```

### ETFService

```typescript
getETFList(): ETFInfoDTO[]
// 병렬 조회: etf_infos + etf_holdings + etf_sector_weights
// Map으로 O(1) 조합

getETFHistory(symbols, startDate, endDate): ETFTimeSeriesDTO[]
// etf_prices 테이블 → { ticker, prices: ETFPriceDTO[] }[]

getETFHistoryMonth(symbols, startDate, endDate): ETFPriceMonthlyDTO[]
// etf_prices_monthly 테이블

getTrends(): ETFPriceDTO[]
// 기본 티커: VOO, QQQ, VTI, BND, VXUS (각 최신 2개)
```

### PortfolioService

```typescript
getPortfolios(): PortfolioDTO[]
// session에서 user_id 추출 → user 포트폴리오 전체 조회
// include: portfolio_assets, portfolio_settings, portfolio_metrics

getPortfolioById(id): PortfolioDTO

savePortfolio(data): PortfolioDTO
// Transaction: portfolios upsert → portfolio_settings upsert
//              → portfolio_assets 삭제+재생성 → portfolio_metrics upsert

deletePortfolio(portfolioId): PortfolioDTO
```

### AuthGuestService

게스트 계정 생성 흐름:
1. 임의 문자열 → `guest_{10자리}@guest.tmp` 계정 생성
2. BetterAuth `signUpEmail()` → isGuest=true, guestExpiresAt=24h 후
3. BetterAuth `signInEmail()` → 자동 로그인
4. 세션 쿠키 반환

---

## 6. 서버 함수 (`lib/server/functions/`)

TanStack Router의 `createServerFn()`으로 정의. 서버에서만 실행되는 함수들.

```
functions/portfolio.ts     — 포트폴리오 CRUD (getPortfoliosFn, getPortfolioByIdFn, savePortfolioFn, deletePortfolioFn)
functions/etf.ts           — ETF 조회, 히스토리
functions/backtesting.ts   — 백테스팅 데이터 조회
functions/benchmark.ts     — 벤치마크 데이터 조회
functions/market.ts        — getMarketDataFn (stockRankings + trendingData 통합)
```

**loader + ensureQueryData 패턴 (SSR 프리페치):**
```typescript
// 라우트 파일에서
loader: () =>
  getQueryClient().ensureQueryData({
    queryKey: queryKeys.xxx,
    queryFn: getXxxFn,
  })
// 컴포넌트에서 useQuery로 동일 키 소비 → 서버에서 채운 캐시 재사용
```

---

## 7. 핵심 계산 로직

### 백테스트 시뮬레이션 (`usePortfolioSimulationMonthly`)

**입력:**
- `data: ETFPriceMonthlyDTO[]` — 월간 가격 데이터
- `initialAmount: number` — 초기 투자금
- `assets: PortfolioAssetReqDTO[]` — 자산 목록 (symbol, weight)
- `setting: PortfolioSettingReqDTO` — startDate, endDate, rebalanceFrequency

**알고리즘 (useMemo):**
```
1. 날짜 범위 필터링
2. createMonthPriceMap() → { "2020-01": { "VTI": 150.5, ... }, ... }
3. getCommonMonths() — 모든 자산에 데이터 있는 월만
4. createInitialMonthlyPortfolio() — 초기 주식수, 남은 현금 계산
5. 월별 순회:
   a. checkRebalanceCondition() — 리밸런싱 시점인지 확인
   b. rebalancePortfolio() — 현재 가치 기준으로 목표 비중대로 재조정
   c. calculatePortfolioValueMonth() — 현재 포트폴리오 가치
   d. 누적 수익률, 월간 수익률 계산
```

**출력: `PortfolioSimulationMonthData[]`**
```typescript
{
  yearMonth: string,              // "2020-01"
  cumulativeReturn: number,       // 소수점 (0.25 = 25%)
  cumulativeReturnsPercent: number,
  portfolioValue: number,
  monthlyReturn: number,
}
```

### 주요 계산 함수 (`riskCalculator.ts`, `backtestCalculator.ts`)

```typescript
calculateCAGR(startVal, endVal, years)
// (endVal / startVal)^(1/years) - 1

calculatMaximumDrawdown(prices[])
// peak에서 최대 하락폭 (음수 값)

calculateDailyReturns(prices[])
// [(price[i] - price[i-1]) / price[i-1], ...]

calcETFRiskReturn(monthlyReturns[])
// annualizedRisk = σ_monthly × √12 × 100
// annualizedReturn = totalReturn^(1/years) × 100 - 100
```

### 리밸런싱 주기

```typescript
enum RebalanceFrequency {
  MONTHLY = "monthly",       // 매월
  QUARTERLY = "quarterly",   // 3,6,9,12월
  SEMIANNUALLY = "semiannually", // 6,12월
  ANNUALLY = "annually",     // 1월
}
```

---

## 8. 인터페이스/타입 정의

### 핵심 DTO

**PortfolioDTO**
```typescript
{ id, name, initialAmount, created, updated, description?, user_id?,
  assets: PortfolioAssetDTO[],
  setting: PortfolioSettingDTO,
  metrics: PortfolioMetricsDTO }
```

**PortfolioAssetDTO**: `{ id, portfolio_id, symbol, weight(0~1), shares }`

**PortfolioSettingDTO**: `{ startDate, endDate, rebalanceFrequency }`

**PortfolioMetricsDTO**: `{ totalReturn, cagr, mdd, volatility, sharpRatio, finalAmount }`

**ETFInfoDTO**: `{ symbol, shortName, longName, holdings?, sectors? }`

**ETFPriceMonthlyDTO**: `{ symbol, year_month, open/high/low/close/adj_close, volume, dividend? }`

**ApiResponse\<T\>**: `{ success, data: T|null, message, statusCode }`

### Zod 스키마 (`interface/schema/portfolio.ts`)

```typescript
portfolioSaveSchema = z.object({
  name: z.string().min(1).max(100),
  initialAmount: z.number().min(10000).max(1_000_000_000),
  description: z.string().max(500).optional(),
  portfolio_id: z.string().optional(),
  assets: z.array({ symbol, weight, shares })
    .refine(총비중합===1),        // 부동소수점 오차 0.0001 허용
  setting: z.object({ startDate, endDate, rebalanceFrequency })
    .refine(endDate > startDate),
  metrics: z.object({ totalReturn, cagr, mdd, volatility, sharpRatio, finalAmount }).optional()
})
```

---

## 9. React Query 키

```typescript
queryKeys = {
  list: ["etf-infos"],
  portfolios: ["portfolios"],
  portfolio: ["portfolio"],
  portfolioSave: ["portfolio-save"],
  backtesting: ["backtesting"],
  backtestingMonthly: ["backtesting-monthly"],
  trends: ["trends"],
  benchmarks: ["benchmarks"],
  login: ["login"],
  market: ["market"],
}
```

---

## 10. 인증 흐름

### Better Auth 설정
- 이메일/패스워드 + Google OAuth (개발 환경만)
- 세션 만료: 7일, 쿠키 캐시: 5분
- 커스텀 유저 필드: `isGuest` (boolean), `guestExpiresAt` (date)

### 게스트 로그인
`guestAuthFn` (서버 함수) →
`AuthGuestService.createGuestAccount()` →
임시 계정 생성 + 자동 로그인 + 세션 쿠키 반환

### 인증 가드
`_authenticated.tsx`의 `beforeLoad`에서 `getSessionFn()` 호출.
세션 없으면 `/login`으로 redirect.

---

## 11. 포트폴리오 프리셋

`lib/data/portfolioPreset.ts`에 6종 정의:
- 3펀드 포트폴리오 (VTI 60% + VXUS 30% + BND 10%)
- 100% 주식형 (VTI + QQQ + VXUS)
- 게으른 포트폴리오
- 은퇴 안전형
- 채권 중심형
- 성장 중심형

`initialAmount` 기본값: `10000`

---

## 12. TanStack Start 특이사항 (Next.js와 차이점)

| 항목 | Next.js (원본) | TanStack Start (현재) |
|------|---------------|----------------------|
| 라우팅 | App Router (`app/` 폴더) | 파일 기반 (`routes/` 폴더) |
| API 라우트 | `app/api/*/route.ts` | `createServerFn()` 서버 함수 |
| 서버 컴포넌트 | 기본 RSC | `loader`로 SSR 데이터 주입 |
| 인증 플러그인 | `nextCookies()` | nitro 플러그인 방식 |
| 런타임 | Node.js | Nitro (서버리스/엣지 지원) |
| 번들러 | Webpack/Turbopack | Vite + Rolldown |
| 서버 전용 파일 | `server/` 디렉터리 | `*.server.ts` 파일명 컨벤션 |

**알려진 이슈:**
- Better Auth + Nitro 플러그인 충돌 가능성 (memory 참조)
- SSR hydration 시 QueryClient를 `shellComponent`에서 생성하므로 서버/클라이언트 공유 불가 → `useQuery` staleTime 설정 주의

---

## 13. 환경 변수

```
DATABASE_URL          — PostgreSQL 연결 문자열 (Supabase)
GOOGLE_CLIENT_ID      — Google OAuth
GOOGLE_CLIENT_SECRET  — Google OAuth
BETTER_AUTH_SECRET    — 세션 서명 키
NEXT_PUBLIC_APP_URL / VITE_APP_URL — 앱 기본 URL
```
