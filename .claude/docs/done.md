# done.md — 완료 업무 아카이빙

> 완료된 작업의 결정·이탈점 기록. 파일별 변경 전량은 git 히스토리 참조.

## Revolut 디자인 시스템 적용 (2026-05-30)

### Phase 1 — 디자인 토큰 (`src/styles.css`)
- 폰트: Fraunces → Inter, Pretendard @font-face 블록 제거
- shadcn CSS 변수에 Revolut 값 직접 할당 (`--primary: #494fdf` 등)
- `.dark` 모드: canvas-dark(#000) 기반으로 리매핑
- body 배경 단색 전환, radial-gradient/overlay 제거
- border-radius scale: sm:8px / md:12px / lg:20px / xl:28px

### Phase 2 — shadcn 컴포넌트 (`src/components/ui/`)
- **Button**: `rounded-full`, default `h-9/px-4`, lg `h-12/px-7`
- **Card**: `rounded-lg`(20px), `ring` 제거 → `border border-border`
- **Input**: `h-14`(56px), `rounded-md`(12px), `px-4`
- **Badge**: `rounded-full`

### Phase 3 — 레이아웃 컴포넌트
- **gnb.tsx**: `bg-gray-950` → `bg-sidebar`, `hover:bg-gray-800` → `hover:bg-sidebar-accent`
- **pageContainer.tsx**: `2xl:w-4/5` → `max-w-[1200px] mx-auto`
- **login.tsx**: 하드코딩 색상 → 시멘틱 클래스, 버튼 `variant="outline"`

### Phase 4 — Home 컴포넌트 (`src/components/home/`)
- 전 컴포넌트: `bg-white` → `bg-card`, `shadow-sm` 제거, `border-gray-*` → `border-border`
- `text-gray-900` → `text-foreground`, `text-gray-500/600` → `text-muted-foreground`
- **index.tsx** BenchmarkCharts 래퍼도 동일하게 정리

## Revolut 디자인 시스템 — plan Phase 6~9 완료 (2026-06-05)

> 기존 done.md Phase 2 기록은 낡음: Button 실제 값은 `default h-12` / `lg h-14` / `sm h-9`(plan 목표대로 적용됨). Card는 `rounded-lg`(20px) 유지.

### plan Phase 6 — Backtesting
- **portfolioMetrics.tsx**: 하단 지표 카드 4개(CAGR/MDD/변동성/샤프) `bg-gray-50 rounded-lg text-gray-600` → `bg-muted rounded-xl text-muted-foreground` (상단 카드와 통일). LineChart custom 툴팁 HTML `bg-white/border-gray-200/text-gray-900/600` → `bg-card/border-border/text-foreground/muted-foreground`
- **portfolioBuilder.tsx**: PieChart 툴팁 HTML 동일 토큰화
- **portfolioSetting.tsx**: 기적용 확인(변경 없음)

### plan Phase 7 — Market
- **capSortedTable.tsx**: `bg-gray-100` → `bg-muted`, 로고 `border-gray-100`/`bg-gray-200` → `border-border`/`bg-muted`
- **marketTrendTable.tsx**: 로고 `border-gray-100`/`bg-gray-200` → `border-border`/`bg-muted`, 중립 배지 `bg-gray-100 text-gray-700` → `bg-muted text-muted-foreground`
- **cardTicker.tsx**: 기적용 확인(변경 없음). 상승/하락 status 배지(green/red/blue)는 의미색이라 유지

### plan Phase 8 — Portfolio
- **portfolioList.tsx**: 빈 상태 `bg-gray-50/400`·`text-gray-900/500`·`border-gray-*` → `bg-muted`·`bg-muted-foreground`·`text-foreground/muted-foreground`·`border-border`, `text-white` → `text-background`, `rounded-lg` → `rounded-xl`
- **portfolio/$id.tsx**(라우트): LineChart 툴팁 `bg-white shadow-lg` → `bg-card border border-border`(shadow 제거), `text-gray-800/700` → `text-foreground/muted-foreground`, 중립 추세 아이콘 `text-gray-600` → `text-muted-foreground`
- **aiAnalyzePanel.tsx**: `bg-white` → `bg-card`(+`border border-border rounded-xl`), `text-black` → `text-foreground`
- **portfolioListItem.tsx**: 기적용 확인(변경 없음)

### plan Phase 9 — 차트/전역
- **lineChart.tsx**: 로딩 fallback `bg-gray-200` → `bg-muted` (fontFamily는 Pretendard — 아래 "폰트 기조" 참조)
- **pieChart.tsx / bubbleChart.tsx**: 로딩 fallback `bg-gray-200` → `bg-muted`
- **treeMapChart.tsx**: 툴팁 `bg-white border shadow-lg` → `bg-card border border-border`(shadow 제거), `text-gray-500/600` → `text-muted-foreground`
- **pageContainer.tsx**: `p-6` → `p-4 md:p-6 lg:p-8` (반응형 패딩)

### 폰트 기조 — Pretendard 전면 전환 (2026-06-05)
- **styles.css**: Google Fonts `Inter @import` 제거. `public/fonts/Pretendard-*.woff2`를 로컬 `@font-face`(400/500/600/700)로 선언. `--font-sans` / `--font-heading` → `'Pretendard', 'Geist Variable', sans-serif`
- 차트 폰트 통일: **lineChart.tsx** `fontFamily` Pretendard, 인라인 툴팁 `style="font-family:..."` 3곳(**portfolioMetrics / portfolioBuilder / benchmarkCharts**) Inter → Pretendard
- **benchmarkCharts.tsx** 툴팁 잔존 회색(`bg-white`/`border-gray-200`/`text-gray-900`)도 함께 토큰화
- DESIGN.md의 Aeonik Pro/Inter 표기는 Revolut 원본 레퍼런스로 그대로 둠(구현 폰트 아님)

> 후속 미처리 항목(bubbleChart `next/dynamic` 잔재 등)은 `plan.md` Phase 0 / `rules.md` 회고로 이전.
