# plan.md — /market 라우트 마이그레이션

## 목표

Next.js의 `/market` 페이지를 TanStack Start의 `/market` 라우트로 이관.

---

## 현황 파악

### Next.js (원본)
- `app/(main)/market/page.tsx` — Server Component. `MarketService`를 직접 호출해 데이터 수집 후 props로 하위 컴포넌트에 전달
- 하위 컴포넌트 6개: `RaiseCard`, `LowerCard`, `HotCard`, `CapSortedTable`, `MarketTrendTable`, `UsTreeMap` (모두 `"use client"`)
- `UsHeatMap`은 페이지에서 사용 안 됨 (코드는 존재)
- `next/image`, `next/dynamic` 의존성 있음

### TanStack (현재)
- `routes/_authenticated/market/index.tsx` — placeholder (`Hello "/market/"!`)
- `lib/server/marketService.server.ts` — 이미 이관 완료
- `components/chart/heatMapChart.tsx`, `treeMapChart.tsx` — 이미 존재하나 `next/dynamic` 의존성 잔존
- `interface/dto/market.ts` — 이미 이관 완료

---

## 작업 목록

### 1. 서버 함수 추가
**파일:** `src/lib/server/functions/market.ts` (신규)

```typescript
export const getMarketDataFn = createServerFn({ method: 'GET' }).handler(async () => {
  const marketService = createMarketService()
  const stockRankings = await marketService.getUsStockRanking()
  const trendingData = await marketService.getTradingVolumeTrending(
    stockRankings.current.map((item) => item.symbol)
  )
  // MarketTrending 조합 (logoUrl, shortName 병합)
  return { stockRankings, trendingData: ... }
})
```

### 2. React Query 키 추가
**파일:** `src/lib/hooks/query/keys.ts`

`market: ['market'] as const` 추가

### 3. 차트 컴포넌트 next/dynamic 제거
**파일:** `src/components/chart/heatMapChart.tsx`, `treeMapChart.tsx`

`next/dynamic`을 제거하고 `import ReactApexChart from 'react-apexcharts'` 직접 import로 교체.
(TanStack Start/Vite 환경에서는 dynamic import 불필요)

### 4. 마켓 UI 컴포넌트 신규 작성
**디렉토리:** `src/components/market/` (신규)

| 파일 | 설명 |
|------|------|
| `cardTicker.tsx` | 종목 태그 칩 (심볼 표시, tooltip) |
| `raiseCard.tsx` | 상승 종목 카드 |
| `lowerCard.tsx` | 하락 종목 카드 |
| `hotCard.tsx` | HOT 종목 카드 (거래대금 증가율 상위 3) |
| `capSortedTable.tsx` | 시가총액 순위 테이블 |
| `marketTrendTable.tsx` | 거래 동향 분석 테이블 (2년) |
| `usTreeMap.tsx` | 트리맵 차트 (시총 + 등락률 시각화) |
| `usHeatMap.tsx` | 히트맵 차트 (대형주 등락률) — 페이지 미사용, 추후 활용 예정 |

변경 사항:
- `next/image` → `<img>` 태그로 교체
- `useRouter` → `useNavigate` 불필요 (이 컴포넌트들엔 라우팅 없음)
- `"use client"` 지시어 제거 (TanStack Start에서 불필요)

### 5. 라우트 파일 작성
**파일:** `src/routes/_authenticated/market/index.tsx`

- `loader`에서 `getQueryClient().ensureQueryData()` + `getMarketDataFn` 호출
- 컴포넌트에서 `useQuery`로 데이터 소비
- 레이아웃: 헤더 → 요약 카드 3개(grid) → CapSortedTable → MarketTrendTable → UsTreeMap

---

## 변환 규칙 요약

| Next.js | TanStack Start |
|---------|---------------|
| `next/image` | `<img>` |
| `next/dynamic` | 직접 import |
| `"use client"` | 제거 |
| Server Component 직접 호출 | `createServerFn` + `loader` |
| `useRouter().push()` | `useNavigate()` (해당 없음) |

---

## 작업 순서

1. `market.ts` 서버 함수 작성
2. `queryKeys`에 `market` 키 추가
3. 차트 컴포넌트 `next/dynamic` 제거
4. `src/components/market/` 컴포넌트 7개 작성
5. `routes/_authenticated/market/index.tsx` 라우트 작성
