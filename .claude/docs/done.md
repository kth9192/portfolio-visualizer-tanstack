# done.md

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
