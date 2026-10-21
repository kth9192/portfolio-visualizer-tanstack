# L-1 요약 — 현재 합의안과 승인 상태

- 작성: 메인 세션(매니저 보고를 옮겨 적음)
- 근거: `01-manager-brief.md`, `02-designer.md`, `03-manager-review.md`
- designer agent ID: `a3ca959e719acd38d`
  - 매니저의 위임 메시지가 전달되지 않아, 메인 세션이 designer를 직접 재개해 02를 받았다.
- 명세는 매니저 검토를 통과했다. 재요청은 없다.
- 정오표 3건은 03의 3절에 있다.
  - 로그아웃 버튼 위치는 `gnb.tsx` 99~107행이다.
  - `ICON_BUTTON_CLASS` 상수는 116~117행에 정의되어 있고, 146·161·185행에서 쓴다.
  - G9는 `main` 기준으로도 측정한다.
- 기준 커밋: 13491d2

## 핵심

### 사이드바 포커스
- 현재 링은 `--ring/50`이고, 검정 배경 위에서 대비가 1.61:1이다(계산값). 3:1에 못 미친다.
- 흰색 2px 링 `ring-sidebar-foreground`로 바꾼다.
  - 대비: 검정 위 21.0:1, 활성 배경 `#16181a` 위 17.8:1
- 대상: 로고, 네비 링크, 로그아웃, `ICON_BUTTON_CLASS`(토글, 모바일 메뉴 열기·닫기)

### 스피너
- `CustomSpinner`에 기본 크기 `size-6`을 주고 `role="status"`와 sr-only 문구 `불러오는 중입니다`를 넣는다.
- 로그인 화면의 `size-8`이 기본값보다 우선하는지는 가설이며, S3에서 확인한다.
- portfolioMetrics의 스피너는 지금 크기 클래스가 없어 4×4px로 그려지고, 이번 변경으로 24×24px가 된다.

### 차트 폴백
- `lineChart`와 `pieChart`의 "차트 로딩 중..." 텍스트를 Home 형식으로 바꾼다.
  - 형식: `role="status"`, sr-only 문구, 펄스, `motion-reduce`, `rounded-lg`
- 높이 `h-64`는 유지한다. Home 밖 3개 화면은 모양만 바뀐다.

### Home 스켈레톤
- 공용 컴포넌트는 만들지 않는다.
- 벤치마크 스켈레톤(`benchmarkCharts.tsx` 315행)에 `motion-reduce:animate-none`만 추가한다.
- 승인된 Home 로딩 높이(125·144·384/448px)는 그대로다.

### 변경 범위
- 바꾸는 파일 5개: `gnb.tsx`, `lineChart.tsx`, `pieChart.tsx`, `customSpinner.tsx`, `benchmarkCharts.tsx`
- `ui/*`, `styles.css`, `login.tsx`, `portfolioMetrics.tsx`는 건드리지 않는다.
- 검증: F1~F6, S1~S7, G1~G10을 800px와 375px에서 확인하고, 375px에서는 드로어 Tab 이동을 포함한다.

## 승인 항목 (2026-10-21 사용자가 1~8 모두 매니저 추천대로 "예")

1. 명세 `02-designer.md` 전체를 정오표 3건을 반영해 승인하는가?
2. (a) Home 스켈레톤 공용 컴포넌트는 만들지 않고, 벤치마크 스켈레톤에 `motion-reduce:animate-none` 한 줄만 추가하는가?
3. (b) `lineChart`와 `pieChart` 폴백을 `role="status"` + sr-only + 펄스 + `motion-reduce`로 바꾸는가? Home 밖 3개 화면에서 텍스트가 사라지고 모서리가 `rounded-lg`가 된다. 높이는 그대로다.
4. (c) `CustomSpinner`에 기본 `size-6`과 `role="status"`, sr-only 문구 `불러오는 중입니다`를 넣는가?
5. 스피너에는 `motion-reduce`를 넣지 않고, 모션 줄이기 설정에서도 계속 회전하게 두는가?
6. (d) 사이드바 포커스를 흰색 2px 링(d2)으로 하는가? 아니오면 파란 링에 offset을 주는 d1로 간다.
   - d1의 대비는 검정 위 3.47:1, 활성 배경 위 2.94:1이다.
7. 접힌 사이드바 툴팁이 키보드 포커스로 열리지 않는 문제는 후속 후보로 두는가?
8. 기준 커밋을 13491d2로 고정하고, 800px·375px 검증에 `main` 기준 넘침 측정을 넣는가?

## 다음 단계

[승인] → 구현 인계(`docs/handoff/l-1.md`) → 구현 → gpt-reviewer 교차 검토 → 문서 갱신 → 커밋

## 결과 (2026-10-21)

- 5개 파일을 구현했다(+39/-11). `pnpm check` 통과(129/129).
- 교차 검토(`04-review.md`)는 1차에 증빙 부족(F1 스크린샷, S6 실측)으로 보류됐다. 보완 후 재검토에서 반영 가능, 코드 결함 0건으로 판정됐다.
- S6: Home 로딩 높이는 800px 125 / 144×5 / 448, 375px 125 / 144×5 / 384로 그대로다.
- 미확인(코드 근거): S4 접근성 트리, S5 축소 모션 에뮬레이션, G8 차트 로드 후 비교, 실제 Suspense 폴백·스피너 장면.
- F4 기대 순서 문구를 DOM 순서로 정정했다(02, 인계).
- 후속 후보에 모바일 상단 로고의 파란 글자(기존 문제)를 추가했다.
