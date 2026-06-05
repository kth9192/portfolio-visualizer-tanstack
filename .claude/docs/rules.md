# rules.md — 작업 규칙 및 회고

> plan.md 작성 전 반드시 참조. 신규/수정 코드는 아래 규칙을 따른다.

## 1. 디자인 · 스타일 규칙 (Revolut 기조)

### 폰트
- 전체 기조 = **Pretendard**. `public/fonts/Pretendard-*.woff2` 로컬 `@font-face`(400/500/600/700).
- `--font-sans` / `--font-heading` = `'Pretendard', 'Geist Variable', sans-serif`. 신규 폰트 추가 금지.
- ApexCharts 등 JS 폰트 지정·툴팁 인라인 `font-family`도 Pretendard.
- DESIGN.md의 Aeonik Pro/Inter는 Revolut 원본 레퍼런스일 뿐 구현 폰트가 아니다.

### 인라인 스타일 금지
- `style={{}}` / `style="..."` 금지, Tailwind 유틸리티 클래스만 사용.
- 예외: JS 런타임 계산값(ApexCharts 옵션 등). 이때도 가능하면 `getComputedStyle()`로 CSS 변수 연동.

### Semantic Token 강제 (하드코딩 색상 금지)
| 하드코딩 | 토큰 |
|---|---|
| `bg-white` | `bg-background` / `bg-card` |
| `text-gray-900` / `text-black` | `text-foreground` |
| `text-gray-600/500` | `text-muted-foreground` |
| `border-gray-100/200` | `border-border` |
| `bg-gray-50` | `bg-muted` |
| `bg-gray-100` | `bg-secondary` / `bg-muted` |
| `text-white`(반전 영역) | `text-background` |

- 상승/하락 등 **의미색**(green/red/blue status)은 유지한다.

### 컴포넌트 규격
- Button: default `h-12` / lg `h-14` / sm `h-9`, `rounded-full`
- Card: `rounded-lg`(20px), `border border-border`, shadow 미사용
- Input: `h-14`
- Canvas: 로그인/사이드바 `dark`, 메인 콘텐츠 `light`

### 차트
- light 유지, 툴팁 `bg-card border border-border rounded-lg`(shadow 제거), grid `#e2e2e7`.

## 2. 구현 규칙 (TanStack Start / 데이터)
- 새 Query는 `staleTime` 기존 5분 패턴 준수.
- `createServerFn` 핸들러 try-catch 필수(hydration 실패 방지). 단 "데이터 없음"과 "에러"를 구분할 것.
- SSR 프리페치는 loader의 `ensureQueryData`.

## 3. 회고 (Lessons)
- **done.md 드리프트**: 완료 문서에 파일별 변경을 전량 복제하면 코드와 어긋난다(Button `h-9` 오기 사례). done은 "무엇을·왜·이탈점 + 코드 링크"만 남기고 파일 나열은 git에 맡긴다.
- **문서 1항목 1위치**: 한 작업은 plan/task/done 중 한 곳에만 둔다. 규칙은 rules.md, 지식은 research.md — 작업 문서에 섞지 않는다.
- **Next 잔재**: `bubbleChart.tsx`가 `next/dynamic` 사용 — TanStack 환경에서 미동작, 정리 필요.
