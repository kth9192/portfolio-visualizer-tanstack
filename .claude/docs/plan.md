# plan.md — Revolut 디자인 시스템 적용

## 목표

`DESIGN.md`에 정의된 Revolut 스타일 디자인 토큰 및 컴포넌트 스타일을 프로젝트에 이식한다.
현재 teal/sea 테마(glassmorphism)를 Revolut의 **흑/백 두 모드 캔버스 + 코발트 바이올렛** 시스템으로 교체한다.

---

## 현황

| 항목 | 현재 상태 |
|------|-----------|
| 폰트 | Geist Variable (body), Fraunces (display), Pretendard |
| 색상 | teal/sea 테마 — `--lagoon`, `--sea-ink`, `--palm` 등 커스텀 변수 |
| 테마 방식 | `styles.css`에 CSS 변수 + Tailwind v4 `@theme inline` |
| 컴포넌트 | shadcn/ui 기반 (`src/components/ui/`) |
| 반응형 | 미정의 (Tailwind 기본 breakpoints) |
| 그림자 | `island-shell`, `feature-card` 등 글라스모피즘 스타일 |

---

## 디자인 원칙 요약 (DESIGN.md → 적용 규칙)

1. **두 모드 캔버스** — `canvas-dark` (#000) 스토리텔링, `canvas-light` (#fff) 카탈로그. 섹션 단위 풀블리드 전환.
2. **폰트** — 헤드라인: Inter Display 또는 Geist (Aeonik Pro 대체), 본문: Inter. Fraunces/Pretendard 제거.
3. **Primary CTA** — 흰 pill on 다크 캔버스. `--primary`는 코발트 바이올렛 `#494fdf`으로 재정의.
4. **그림자 없음** — `box-shadow` 대신 `surface-elevated` (#16181a) 로 depth 표현.
5. **Border-radius** — 버튼 `9999px`, 카드 `20px`, 인풋 `12px`.

---

## 작업 목록

### Phase 1 — 디자인 토큰 (CSS 변수 교체) ✅

**파일:** `src/styles.css`

#### 1-1. 폰트 교체
- Google Fonts에서 **Inter** 로드 (이미 system-level 또는 추가)
- `--font-sans` → `'Inter', sans-serif`
- `--font-heading` → `'Inter', sans-serif` (Aeonik Pro 대체)
- Fraunces `@import` 제거, Pretendard `@font-face` 제거 (파일은 유지, 참조만 제거)

#### 1-2. 색상 토큰 교체
현재 sea/teal 변수들을 DESIGN.md 토큰으로 교체:

```css
:root {
  /* Brand */
  --rv-primary: #494fdf;
  --rv-primary-bright: #4f55f1;
  --rv-primary-deep: #3a40c4;
  --rv-on-primary: #ffffff;

  /* Canvas */
  --rv-canvas-light: #ffffff;
  --rv-canvas-dark: #000000;
  --rv-surface-soft: #f4f4f4;
  --rv-surface-elevated: #16181a;
  --rv-surface-deep: #0a0a0a;

  /* Text */
  --rv-ink: #191c1f;
  --rv-body: #1f2226;
  --rv-mute: #505a63;
  --rv-stone: #8d969e;
  --rv-on-dark: #ffffff;
  --rv-on-dark-mute: rgba(255,255,255,0.72);
  --rv-faint: #c9c9cd;

  /* Dividers */
  --rv-hairline-light: #e2e2e7;
  --rv-hairline-dark: rgba(255,255,255,0.12);
  --rv-divider-soft: rgba(255,255,255,0.06);

  /* Accent (illustration only) */
  --rv-accent-teal: #00a87e;
  --rv-accent-pink: #e61e49;
  --rv-accent-danger: #e23b4a;
  --rv-link: #376cd5;
}
```

shadcn 변수도 Revolut 팔레트로 리매핑:

```css
:root {
  --background: var(--rv-canvas-light);
  --foreground: var(--rv-ink);
  --primary: var(--rv-primary);
  --primary-foreground: var(--rv-on-primary);
  --secondary: var(--rv-surface-soft);
  --secondary-foreground: var(--rv-ink);
  --muted: var(--rv-surface-soft);
  --muted-foreground: var(--rv-mute);
  --border: var(--rv-hairline-light);
  --input: var(--rv-hairline-light);
  --destructive: var(--rv-accent-danger);
  --radius: 12px;  /* rounded-md 기준 */
}

.dark {
  --background: var(--rv-canvas-dark);
  --foreground: var(--rv-on-dark);
  --card: var(--rv-surface-elevated);
  --card-foreground: var(--rv-on-dark);
  --primary: var(--rv-canvas-light);      /* dark mode CTA = white pill */
  --primary-foreground: var(--rv-canvas-dark);
  --border: var(--rv-hairline-dark);
}
```

#### 1-3. body 배경 교체
기존 radial-gradient 배경 제거 → 단색 `background-color: var(--background)`.
`body::before`, `body::after` 글라스/그리드 overlay 제거.

#### 1-4. border-radius scale
```css
@theme inline {
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-xl: 28px;
  /* full은 Tailwind rounded-full로 처리 */
}
```

---

### Phase 2 — shadcn/ui 컴포넌트 variant 업데이트

#### 2-1. Button (`src/components/ui/button.tsx`)
기존 variant 유지하되 Revolut 스타일로 값 조정:
- 모든 버튼 `rounded-full`, default size height 48px
- `default`: primary(#494fdf) 배경
- `outline`: border 1px, rounded-full
- `secondary`: surface-soft 배경
- `ghost`: 기존 유지

#### 2-2. Card (`src/components/ui/card.tsx`)
- `rounded-lg` (20px), 그림자 제거, border `--border` 유지

#### 2-3. Input (`src/components/ui/input.tsx`)
- height 56px, `rounded-md` (12px)

#### 2-4. Badge (`src/components/ui/badge.tsx`)
- `default`: primary 배경, rounded-full
- `secondary`: surface-soft 배경, rounded-full
- `outline`: border, rounded-full

---

### Phase 3 — 레이아웃 컴포넌트 업데이트

#### 3-1. GNB Sidebar (`src/components/gnbSidebar.tsx`)
- 배경: `bg-sidebar` (#000), 텍스트: `text-sidebar-foreground`
- 높이: 64px

#### 3-2. PageContainer (`src/components/container/pageContainer.tsx`)
- max-width 1200px, 수직 padding 유지

#### 3-3. Login 페이지 (`src/routes/login.tsx`)
- 검정 배경 hero, 버튼 primary variant

---

### Phase 4 — Home 컴포넌트 업데이트

**파일들:** `src/components/home/`
- shadcn Card, Button variant 활용해 Revolut 느낌으로 Tailwind 클래스 조정

---

## 작업 순서

1. **Phase 1** — `styles.css` 토큰 교체 ✅
2. **Phase 2** — shadcn 컴포넌트 variant 조정
3. **Phase 3** — 레이아웃 컴포넌트
4. **Phase 4** — Home 컴포넌트

---

## 리스크 및 주의사항

- **Aeonik Pro 미사용**: 라이선스 필요 → Inter Display 또는 Geist로 대체. letter-spacing -1% 적용 필수.
- **기존 dark mode 변수**: 현재 `.dark` 클래스 기반 → 그대로 유지하되 토큰만 교체.
- **shadcn oklch 색상**: 현재 `--primary: oklch(0.205 0 0)` — hex로 리매핑 시 oklch 계산 필요하거나 hex로 직접 override.
- **chart 색상**: ApexCharts 차트 내부 색상은 컴포넌트 레벨에서 별도 처리.
- **island-shell / feature-card**: 기존 CSS 클래스 사용 컴포넌트 모두 교체 필요 (grep 필요).
