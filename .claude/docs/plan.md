# plan.md — Revolut 디자인 시스템 적용

## 목표

`DESIGN.md`에 정의된 Revolut 스타일 디자인 토큰 및 컴포넌트 스타일을 프로젝트에 이식한다.
현재 teal/sea 테마(glassmorphism)를 Revolut의 **흑/백 두 모드 캔버스 + 코발트 바이올렛** 시스템으로 교체한다.

---

## 구현 제약사항 ⚠️

### 인라인 스타일 금지

`style={{ ... }}` 또는 `style="..."` 형태의 인라인 스타일을 절대 사용하지 않는다.
모든 스타일은 Tailwind 유틸리티 클래스로만 작성한다.

```tsx
// ❌ 금지
<div style={{ color: '#494fdf', fontSize: '14px' }}>

// ✅ 올바른 방법
<div className="text-primary text-sm">
```

유일한 예외는 JS에서 동적으로 계산된 값만 필요한 경우(예: ApexCharts 옵션 객체)로,
그때도 `getComputedStyle()`로 CSS 변수 값을 읽어 Tailwind/CSS 변수 시스템과 연동한다.

### 기존 Tailwind · 폰트 시스템 존중

`src/styles.css`에 이미 정의된 토큰과 폰트를 그대로 사용한다. 새로운 폰트를 추가하거나
CSS 변수를 임의로 추가하지 않는다.

| 항목 | 현재 설정 | 조치 |
|------|-----------|------|
| 기본 폰트 | `--font-sans: 'Inter', 'Geist Variable', sans-serif` | 그대로 유지 |
| Heading 폰트 | `--font-heading: 'Inter', 'Geist Variable', sans-serif` | 그대로 유지 |
| Aeonik Pro | DESIGN.md 레퍼런스용 — 미사용 | Inter로 대체, `tracking-tight` 적용 |
| 색상 토큰 | `--primary`, `--muted`, `--border` 등 CSS 변수 | 모두 Tailwind semantic class로만 참조 |

Revolut 디자인은 **레퍼런스**다. 색상값·컴포넌트 규격은 DESIGN.md를 따르되,
구현은 반드시 기존 Tailwind 변수(`bg-primary`, `text-muted-foreground`, `border-border` 등)로 표현한다.

---

## 설계 결정 사항

### Two-mode Canvas 재해석 (SPA 컨텍스트)

Revolut 마케팅 사이트의 dark/light 전환을 SPA 앱에서 다음과 같이 해석:

| 영역 | Canvas Mode | 적용 근거 |
|------|-------------|-----------|
| 로그인 페이지 | `canvas-dark` (full page) | 첫인상, 브랜드 히어로 |
| GNB 사이드바 | `canvas-dark` (항상) | `bg-sidebar: #000000` 유지 |
| 메인 콘텐츠 영역 | `canvas-light` (기본) | 데이터 가독성 우선 |
| 특별 강조 섹션 | `canvas-dark` (선택적) | 빈 상태 CTA 등 필요시만 |

### 컴포넌트 규격 결정

| 컴포넌트 | 현재 | 목표 |
|----------|------|------|
| Button default | `h-9` (36px) | `h-12` (48px) |
| Button lg | `h-12` | `h-14` (56px) |
| Button sm | `h-7` | `h-9` (36px) |
| Card radius | `rounded-lg` | `rounded-xl` (20px) |
| Input height | `h-14` (56px) | 유지 |

### 차트 전략

- 앱 기본이 light canvas이므로 차트도 light 유지
- 툴팁: `bg-card rounded-lg border border-border` (shadow 제거)
- grid 색상: `#e2e2e7` (border 토큰)
- ApexCharts는 JS에서 색상 설정 → `getComputedStyle()`로 CSS 변수 값 추출하거나 상수 관리

### 하드코딩 색상 교체 원칙

| 하드코딩 | Semantic Token |
|----------|----------------|
| `bg-white` | `bg-background` 또는 `bg-card` |
| `text-gray-900` | `text-foreground` |
| `text-gray-600` | `text-muted-foreground` |
| `border-gray-200` | `border-border` |
| `bg-gray-50` | `bg-muted` |
| `bg-gray-100` | `bg-secondary` |

---

## 작업 목록

### Phase 1 — 디자인 토큰 (CSS 변수 교체) ✅

**파일:** `src/styles.css` — **완료**

- Inter 폰트 로드 ✅
- Revolut 색상 토큰 CSS 변수 정의 ✅
- shadcn 변수 리매핑 ✅
- `.dark` 모드 토큰 ✅
- border-radius scale (`--radius-sm/md/lg/xl`) ✅
- 배경 radial-gradient 제거, 단색 배경 ✅

---

### Phase 2 — shadcn/ui 기반 컴포넌트 규격 조정

#### 2-1. Button (`src/components/ui/button.tsx`)

- `default` size: `h-9` → `h-12` (48px)
- `lg` size: `h-12` → `h-14` (56px)
- `sm` size: `h-7` → `h-9` (36px)
- `icon` size: `size-9` → `size-12`
- `icon-sm` size: `size-7` → `size-9`

#### 2-2. Card (`src/components/ui/card.tsx`)

- `rounded-lg` → `rounded-xl` (20px) 확인/수정

#### 2-3. Badge (`src/components/ui/badge.tsx`)

- `rounded-full` 확인
- variant 색상 Revolut 토큰으로 정리

---

### Phase 3 — GNB Sidebar Polish

**파일:** `src/components/gnb.tsx`

#### 3-1. Active 라우트 표시

- `Link` 컴포넌트에 `activeProps` 추가 또는 `useMatchRoute()` 활용
- Active 스타일: `bg-sidebar-accent` + 좌측 코발트 accent bar (3px, `bg-primary`)
- 중첩 라우트 (`/portfolio/$id`) 에서 부모 (`/portfolio`)도 active 처리 확인

#### 3-2. 레이아웃 Polish

- 네비게이션 아이템 높이 통일 (`h-11` = 44px)
- 텍스트 스타일: `text-sm font-medium` (현재 `font-semibold`에서 완화)
- 아이콘 크기: 닫힌 상태 `size-6` (24px)
- padding: `px-4` → `px-6`으로 로고 영역 여유 추가

---

### Phase 4 — 로그인 페이지 (Full Dark Canvas)

**파일:** `src/routes/login.tsx`

- 최상위에 `dark` 클래스 추가 (full page dark canvas)
- `bg-background` (dark에서 `#000000`) 유지
- 헤딩: `text-foreground` (dark에서 `#ffffff`), `text-3xl font-medium tracking-tight`
- 게스트 로그인 버튼: `variant="default"` (dark에서 흰 pill on 검정)
- Google 로그인 버튼: `variant="outline"` (dark에서 border-white/12)
- 버튼 size: `size="lg"` (56px)
- 레이아웃: 중앙 정렬, `max-w-md`

---

### Phase 5 — Home Dashboard

**파일들:** `src/components/home/`, `src/routes/_authenticated/index.tsx`

#### 5-1. TitleComponent (`src/components/home/titleComponent.tsx`)

- 헤딩: `text-3xl font-medium tracking-tight`
- 서브텍스트: `text-sm text-muted-foreground tracking-wide`
- 게스트 알림: `Badge` 컴포넌트로 교체

#### 5-2. PortfolioPresets (`src/components/home/portfolioPresets.tsx`)

- 이모지 `📋` → Lucide `Layers` 또는 `LayoutGrid` 아이콘으로 교체
- Risk 태그: `Badge` 컴포넌트 사용
- 각 preset hover: `bg-muted` 배경
- ArrowRight 버튼: `variant="ghost"` + hover `bg-muted`

#### 5-3. PortfolioList (`src/components/home/portfolioList.tsx`)

- 하드코딩 색상 제거 → semantic token
- 빈 상태 CTA: `Button size="lg"`
- 카드 내부 패딩: `p-6`

#### 5-4. BenchmarkCharts (`src/components/home/benchmarkCharts.tsx`)

- 이모지 `🎯` → Lucide `Target` 아이콘
- 차트 툴팁: `bg-card rounded-lg border border-border` (shadow 제거)
- grid 색상: `#e2e2e7`

#### 5-5. Index 페이지 레이아웃 (`src/routes/_authenticated/index.tsx`)

- 섹션 간 간격: `space-y-8`

---

### Phase 6 — Backtesting Page

**파일들:** `src/components/backtesting/`, `src/routes/_authenticated/backtesting/index.tsx`

#### 6-1. 페이지 타이틀 스타일

- `text-gray-900` → `text-foreground`
- `text-gray-600` → `text-muted-foreground`
- `tracking-tight` 추가

#### 6-2. PortfolioBuilder (`src/components/backtesting/portfolioBuilder.tsx`)

- `bg-white` → `bg-card`
- `border-gray-200` → `border-border`
- `text-gray-700/600` → semantic tokens
- 빈 상태 dashed border: `border-border`

#### 6-3. PortfolioMetrics (`src/components/backtesting/portfolioMetrics.tsx`)

- `bg-white` → `bg-card`
- `border-gray-200` → `border-border`
- `bg-gray-50` → `bg-muted`
- `text-gray-600/700/800/900` → semantic tokens
- 성과 지표 카드: `rounded-xl` 적용
- 툴팁: `bg-card border border-border rounded-lg` (shadow 제거)
- grid 색상: `var(--border)`

#### 6-4. PortfolioSetting (`src/components/backtesting/portfolioSetting.tsx`)

- 동일 하드코딩 색상 교체 패턴 적용

---

### Phase 7 — Market Page

**파일들:** `src/components/market/`, `src/routes/_authenticated/market/index.tsx`

#### 7-1. CardTicker (`src/components/market/cardTicker.tsx`)

- `border-gray-200` → `border-border`
- `text-black bg-white` → `text-foreground bg-card`
- hover: `bg-foreground text-background` (반전 효과)

#### 7-2. CapSortedTable (`src/components/market/capSortedTable.tsx`)

- `bg-gray-100` → `bg-muted`
- `border-gray-100` → `border-border`

#### 7-3. 나머지 Market 컴포넌트

- `raiseCard.tsx`, `lowerCard.tsx`, `hotCard.tsx`, `marketTrendTable.tsx`
- 하드코딩 색상 확인 후 교체

#### 7-4. 페이지 타이틀

- `tracking-tight` 추가, semantic token 교체

---

### Phase 8 — Portfolio Page

**파일들:** `src/components/portfolio/`, `src/routes/_authenticated/portfolio/`

#### 8-1. PortfolioListItem (`src/components/portfolio/portfolioListItem.tsx`)

- `bg-white` → `bg-card`
- `border-gray-200` → `border-border`
- `text-gray-900/600/500` → semantic tokens
- `shadow-sm hover:shadow-md` → 제거, hover 시 `border-ring` 또는 `bg-muted/50`

#### 8-2. 포트폴리오 인덱스 (`src/routes/_authenticated/portfolio/index.tsx`)

- h1 스타일: `text-3xl font-medium tracking-tight`
- `text-gray-600` → `text-muted-foreground`

---

### Phase 9 — 차트 및 전역 레이아웃

#### 9-1. LineChart 기본 옵션 (`src/components/chart/lineChart.tsx`)

- `fontFamily`: `'Inter', sans-serif`
- 로딩 fallback: `bg-gray-200` → `bg-muted`
- 기본 grid 색상: `#e2e2e7`

#### 9-2. PageContainer (`src/components/container/pageContainer.tsx`)

- 반응형 패딩: `p-4 md:p-6 lg:p-8` 고려

---

## 구현 순서

```
Phase 1 (완료) → Phase 2 (기반) → Phase 3 (GNB) → Phase 4 (로그인)
                                                          ↓
                          Phase 5 (홈) → Phase 6-8 (나머지 페이지, 병렬 가능)
                                                          ↓
                                              Phase 9 (차트, 전역)
```

---

## 리스크 및 주의사항

- **Button size 변경**: `h-9` → `h-12`로 바꾸면 기존 레이아웃이 깨질 수 있음. 모든 버튼 사용처 확인 후 필요시 `size="sm"` 명시.
- **TanStack Router active 상태**: 중첩 라우트(`/portfolio/$id`)에서 부모(`/portfolio`)도 active로 표시될 수 있음. `exact` 옵션 또는 `useMatchRoute()` 활용.
- **ApexCharts CSS 변수**: JS에서 색상 설정이므로 CSS 변수 직접 사용 불가. `getComputedStyle()`로 런타임 추출 필요.
- **dark mode 토글 없음**: 로그인 페이지만 `dark` 클래스 하드코딩. 추후 시스템 연동 시 구조 변경 필요.
- **Aeonik Pro 미사용**: Inter로 대체, `letter-spacing: -0.02em` 적용 필수.
