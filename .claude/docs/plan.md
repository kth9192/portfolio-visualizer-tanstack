# plan.md — 기능 확장 계획

> 범위: **분석 기능 심화** + **신규 데이터/시각화**
> 기준 지식: `research.md` · 작업 규칙: `rules.md`(신규 컴포넌트는 semantic token 등 규칙 준수)
> 디자인 시스템 적용(Revolut)은 완료 — `done.md` 참조.

---

## 0. 선행 작업 — lib 리팩터링 (착수 전 권고)

기능 확장(Phase 3·5·6)이 "자산별 수익률 시계열" 위에 세워지는데 기반 함수가 깨져 있어 선결 필요.

- **버그 수정 + 단위 테스트**
  - `backtestCalculator.ts` `calculateCumulativeReturn` — `return`이 for 루프 안에 있어 1개만 반환
  - `backtestCalculator.ts` `getPerETFMonthlyReturns` — 월 키 문자열을 symbol로 인덱싱(오류)
- **중복 제거**: 월간 시뮬레이션 로직이 `backtestCalculator.ts`와 `usePortfolioSimulationMonthly.ts`에 이중 존재 → 단일화. `lib/utils copy.ts`·`DEFAULT_TICKERS` 중복 제거
- **도메인 폴더**: 신규 계산 모듈은 `lib/finance/`(가칭)로 모아 평면 lib 방지
- **에러 처리**: 서비스의 `catch → []/null` 패턴이 "없음/장애"를 혼동 → 구분
- `bubbleChart.tsx`의 `next/dynamic` 잔재 제거(`lazy + Suspense`)

---

## 1. 요구사항 요약

### 확장 방향 1: 분석 기능 심화
- 벤치마크 비교 강화 (현재 부분 구현)
- 롤링 수익률 / 롤링 변동성 시각화
- 자산 간 상관관계 매트릭스
- 드로다운 차트 (Underwater Plot)
- 세부 리스크 지표 확장 (Sortino, Calmar, Beta, Alpha)
- 연도별/기간별 수익률 분해

### 확장 방향 2: 신규 데이터/시각화
- 배당 분석 (`etf_prices.dividend` 필드 활용)
- 섹터 비중 시각화 (`etf_sector_weights` 테이블 활용)
- ETF 상세 페이지 신설 (holdings, sectors)
- 시장 히트맵 컴포넌트 연결 (`heatMapChart.tsx` 재활용)
- 트리맵/버블차트 확장 활용

### 현재 구현 상태

| 항목 | 상태 | 비고 |
|------|------|------|
| 벤치마크 비교 | **부분 구현** | `useGetBenchmarks`, `benchmarkService.server.ts` 존재. 포트폴리오 vs VOO/SPY 차트 작동 중 |
| 기본 리스크 지표 | **구현됨** | CAGR, MDD, Volatility, Sharpe (`backtestCalculator.ts`, `riskCalculator.ts`) |
| 섹터 데이터 | **DB에 존재** | `etf_sector_weights`, ETFService에서 조회 중이나 UI 미노출 |
| Holdings 데이터 | **DB에 존재** | `etf_holdings`, ETFService에서 조회 중이나 UI 미노출 |
| 배당 데이터 | **DB에 존재** | `etf_prices.dividend`, `etf_prices_monthly.dividend`, 미활용 |
| 히트맵 차트 | **컴포넌트 존재** | `heatMapChart.tsx` 래퍼 있음 |
| 트리맵 차트 | **사용 중** | `usTreeMap.tsx`에서 시장 분석에 활용 |

---

## 2. 설계 결정 사항

### 2.1 재사용 가능한 기존 자산

| 자산 | 파일 경로 | 재사용 방안 |
|------|-----------|-------------|
| 차트 래퍼 | `src/components/chart/` | lineChart, heatMapChart, bubbleChart, pieChart, treeMapChart 재활용 |
| 계산 로직 | `src/lib/backtestCalculator.ts` | calculateDailyReturns, calculatMaximumDrawdown, calculateCAGR 확장 기반 |
| 리스크 계산 | `src/lib/riskCalculator.ts` | calcETFRiskReturn 확장하여 Sortino, Calmar 추가 |
| 시뮬레이션 훅 | `src/lib/hooks/usePortfolioSimulationMonthly.ts` | 롤링 계산 로직 추가 시 참조 |
| ETF 서비스 | `src/lib/server/etfService.server.ts` | getETFList에서 이미 holdings/sectors 조회 중 |
| 벤치마크 서비스 | `src/lib/server/benchmarkService.server.ts` | 기간별 벤치마크 데이터 조회 |
| DTO 타입 | `src/interface/dto/` | ETFInfoDTO(holdings, sectors), ETFPriceMonthlyDTO(dividend) |
| Query Keys | `src/lib/hooks/query/keys.ts` | 신규 키 추가 확장 |

### 2.2 신규 필요 항목

| 항목 | 필요 여부 | 상세 |
|------|-----------|------|
| 새 DB 테이블 | 불필요 | 기존 테이블로 모든 기능 구현 가능 |
| 새 계산 함수 | 필요 | Sortino, Calmar, Beta, Alpha, 상관계수, 롤링 계산 |
| 새 서버 함수 | 필요 | 배당 조회, 개별 ETF 상세 조회 |
| 새 라우트 | 필요 | `/etf/$symbol` (ETF 상세) |
| 새 컴포넌트 | 필요 | 상관관계 매트릭스, 드로다운 차트, 배당 차트, 섹터 파이차트 |

### 2.3 기능 선별 (구현 가치 기준)

**우선 구현 (높은 가치, 낮은 복잡도)**
1. 드로다운 차트 (Underwater Plot) — 기존 시뮬레이션 데이터 재활용
2. 연도별 수익률 히트맵 — heatMapChart + 시뮬레이션 데이터 가공
3. 섹터 비중 시각화 — 기존 데이터 + pieChart
4. ETF 상세 페이지 — 기존 ETFService 데이터 + 새 라우트

**2차 구현 (중간 가치/복잡도)**
5. 롤링 수익률/변동성 차트
6. 배당 분석
7. 추가 리스크 지표 (Sortino, Calmar)

**3차 구현 (높은 가치, 높은 복잡도)**
8. 자산 간 상관관계 매트릭스
9. Beta/Alpha 계산

---

## 3. 구현 태스크 목록 (우선순위 순)

### Phase 1: 기존 데이터 활용 시각화 (의존성 없음)

#### Task 1.1: 드로다운 차트 (Underwater Plot)
- 목적: 포트폴리오 최고점 대비 하락률 시계열 시각화
- 데이터: 기존 `PortfolioSimulationMonthData[]` 재활용
- 계산: `src/lib/backtestCalculator.ts`에 `calculateDrawdownSeries(portfolioValues: number[]): number[]` 추가
- 컴포넌트: `src/components/backtesting/drawdownChart.tsx` (LineChart 래퍼, 음수 영역 fill)
- 훅: 불필요 (useMemo로 파생)
- 라우트: `backtesting/index.tsx`, `portfolio/$id.tsx`에 추가
- 작업량: 소

#### Task 1.2: 연도별 수익률 히트맵
- 목적: 연도/월별 수익률 히트맵
- 데이터: 기존 `PortfolioSimulationMonthData[]`
- 계산: `transformToYearlyHeatmap(monthlyData): HeatmapSeries[]` (`backtestCalculator.ts`)
- 컴포넌트: `src/components/backtesting/yearlyReturnHeatmap.tsx` (HeatMapChart 래퍼)
- DTO: `src/interface/dto/portfolio.ts`에 `YearlyReturnData` 추가
- 라우트: `backtesting/index.tsx`, `portfolio/$id.tsx`
- 작업량: 소

#### Task 1.3: 섹터 비중 시각화
- 목적: 포트폴리오 내 ETF 섹터 비중 합산 시각화
- 데이터: 기존 ETFInfoDTO의 `sectors` (ETFService에서 조회 중)
- 계산: `src/lib/portfolioAnalyzer.ts`(신규)에 `aggregateSectorWeights(assets): SectorWeight[]`
- 컴포넌트: `src/components/portfolio/sectorPieChart.tsx` (PieChart 래퍼)
- 훅: `src/lib/hooks/useSectorAggregation.ts` (신규)
- 라우트: `portfolio/$id.tsx`
- 작업량: 중

### Phase 2: ETF 상세 페이지 (Phase 1.3 후)

#### Task 2.1: ETF 상세 페이지 라우트
- 목적: 개별 ETF 정보/holdings/sectors/가격 추이
- 라우트: `src/routes/_authenticated/etf/$symbol.tsx` (신규)
- 서버 함수: `src/lib/server/functions/etf.ts`에 `getETFDetailFn(symbol)`
- 서비스: ETFService에 `getETFDetail(symbol): ETFDetailDTO`
- 컴포넌트:
  - `src/components/etf/etfHeader.tsx`
  - `src/components/etf/holdingsTable.tsx`
  - `src/components/etf/sectorChart.tsx` (Task 1.3 재활용)
  - `src/components/etf/priceChart.tsx`
- Query Key: `queryKeys.etfDetail: ['etf-detail']`
- loader에서 `ensureQueryData` 패턴 적용 (SSR 프리페치)
- 작업량: 중

#### Task 2.2: ETF 상세 링크 연결
- 목적: 포트폴리오 자산 목록 → ETF 상세 이동
- 변경: `portfolio/$id.tsx`, 자산 목록 컴포넌트
- 작업량: 소

### Phase 3: 롤링 분석 및 추가 지표 (Phase 1 후)

#### Task 3.1: 롤링 수익률/변동성 계산
- 계산: `src/lib/rollingCalculator.ts`(신규)
  - `calculateRollingReturn(monthlyReturns, window): number[]`
  - `calculateRollingVolatility(monthlyReturns, window): number[]`
- 작업량: 중

#### Task 3.2: 롤링 차트 컴포넌트
- 컴포넌트: `src/components/backtesting/rollingChart.tsx` (LineChart, 듀얼 Y축)
- 라우트: `portfolio/$id.tsx`
- 작업량: 중

#### Task 3.3: Sortino/Calmar 비율
- 계산: `src/lib/riskCalculator.ts` 확장
  - `calculateSortinoRatio(monthlyReturns, riskFreeRate): number`
  - `calculateCalmarRatio(cagr, mdd): number`
- DTO: `PortfolioMetricsDTO` 확장 또는 `ExtendedMetricsDTO` 신설
- 컴포넌트: `portfolioMetrics.tsx` 지표 카드 추가
- 작업량: 소

### Phase 4: 배당 분석 (Phase 1-3과 병렬 가능)

#### Task 4.1: 배당 데이터 조회 서비스
- 서비스: `etfService.server.ts`에 `getDividendHistory(symbols, startDate, endDate): DividendDataDTO[]`
- DTO: `src/interface/dto/etf.ts`에 `DividendDataDTO`
- 서버 함수: `etf.ts`에 `getDividendsFn`
- Query Key: `queryKeys.dividends: ['dividends']`
- 작업량: 중

#### Task 4.2: 배당 분석 시각화
- 컴포넌트:
  - `src/components/etf/dividendChart.tsx` (연간 배당금 바 차트)
  - `src/components/portfolio/dividendSummary.tsx` (포트폴리오 배당 요약)
- 라우트: `etf/$symbol.tsx`, `portfolio/$id.tsx`
- 작업량: 중

### Phase 5: 상관관계 분석 (Phase 3 후)

#### Task 5.1: 상관계수 계산
- 계산: `src/lib/correlationCalculator.ts`(신규)
  - `calculateCorrelationMatrix(assetReturns: Map<string, number[]>): CorrelationMatrix`
- DTO: `src/interface/dto/analysis.ts`(신규)에 `CorrelationMatrix`
- 작업량: 중

#### Task 5.2: 상관관계 매트릭스 히트맵
- 컴포넌트: `src/components/portfolio/correlationHeatmap.tsx` (HeatMapChart, -1~1 색상 스케일)
- 라우트: `portfolio/$id.tsx`
- 작업량: 중

### Phase 6: Beta/Alpha 분석 (선택적, Phase 5 후)

#### Task 6.1: Beta/Alpha 계산
- 계산: `src/lib/regressionCalculator.ts`(신규)
  - `calculateBeta(portfolioReturns, benchmarkReturns): number`
  - `calculateAlpha(portfolioReturn, beta, benchmarkReturn, riskFreeRate): number`
- 서비스: 벤치마크 월간 수익률 조회 (`benchmark_data.monthly_return` 활용)
- 작업량: 중

---

## 4. 주의사항 및 위험 요소

### 4.1 데이터
- **dividend 필드 NULL**: 일부 ETF 배당 데이터 없음 → "데이터 없음" 처리
- **섹터 데이터 불완전**: Optional 처리
- **월간 데이터 간극**: 기존 `getCommonMonths` 활용
- **벤치마크 기간 불일치**: 포트폴리오 기간과 정렬 필요

### 4.2 성능
- **상관관계 O(N^2)**: 10개 이상 자산 시 서버 사이드 계산 고려
- **롤링 계산**: 월간 데이터 기준 적정, 클라이언트 useMemo 가능
- **다중 차트**: ApexCharts 다중 인스턴스 메모리 부담 → Suspense + lazy loading

### 4.3 TanStack Start / SSR
- **QueryClient 서버/클라이언트 불일치**: 새 Query는 `staleTime` 설정 주의 (기존 5분 패턴 준수)
- **서버 함수 에러 핸들링**: `createServerFn` try-catch 필수 (hydration 실패 방지)
- **ETF 상세 SSR**: `loader`에서 `ensureQueryData` 프리페치

### 4.4 UI/UX
- **차트 과밀**: 포트폴리오 상세 페이지 탭/아코디언 구분
- **디자인 규칙 준수**: 새 컴포넌트는 `rules.md`의 semantic token·폰트 규칙 필수
- **모바일 대응**: 히트맵/상관관계 매트릭스 반응형 처리

### 4.5 의존성 다이어그램

```
Phase 0 (선행 리팩터링)
         ↓
Phase 1 (병렬 가능)
├── Task 1.1: 드로다운 차트
├── Task 1.2: 연도별 히트맵
└── Task 1.3: 섹터 비중 시각화
         ↓
Phase 2 (Phase 1.3 후)
├── Task 2.1: ETF 상세 페이지 ← Task 1.3 섹터 차트 재활용
└── Task 2.2: ETF 링크 연결
         ↓
Phase 3 (Phase 1 후)
├── Task 3.1: 롤링 계산 로직
├── Task 3.2: 롤링 차트 ← Task 3.1 의존
└── Task 3.3: Sortino/Calmar
         ↓
Phase 4 (병렬 가능)
├── Task 4.1: 배당 서비스
└── Task 4.2: 배당 시각화 ← Task 4.1 의존
         ↓
Phase 5 (Phase 3 후)
├── Task 5.1: 상관계수 로직
└── Task 5.2: 상관관계 히트맵 ← Task 5.1 의존
         ↓
Phase 6 (선택적, Phase 5 후)
└── Task 6.1: Beta/Alpha
```
