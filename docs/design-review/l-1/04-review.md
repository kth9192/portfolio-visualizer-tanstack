# L-1 교차 검토 (사이드바 포커스 링·스피너·차트 폴백)

- 검토: reviewer(Claude, agent ID `a267ac7fcc7f0d705`), GPT(codex exec read-only, session `01a15d87-5892-7cc0-9853-e068c00438d0`), 2026-10-21. 1차 검토에서 증빙 부족 판정 → 증빙 보완 → 재검토.
- 기준 커밋 `13491d2`. 변경: `src` 5개 파일(`gnb.tsx`, `lineChart.tsx`, `pieChart.tsx`, `customSpinner.tsx`, `benchmarkCharts.tsx`)과 `docs/decisions.md`
- 판정 기준: `docs/handoff/l-1.md` 검증 목록(F1~F6, S1~S7, G1~G10)과 추가 판정 (1)~(3). 명세는 `02-designer.md`, 정오표는 `03-manager-review.md` 3절.
- 결론: **반영 가능.** 코드 결함은 0건이다. F4 기대 순서 문구 정정은 커밋 전에 처리했다.
- 본문은 리뷰어 보고를 메인 세션이 저장했다. 리뷰어에게는 파일 쓰기 권한이 없다.

## 1차 → 재검토 경과

- 1차: F1(스크린샷 6장 중 2장), S6(Home 로딩 높이 실측 없음), 추가 판정 (1)을 증빙 부족으로 실패 판정했다. 코드 수정은 요구하지 않았다.
- 보완 내용
  - F1: 스크린샷 4장을 추가했다(토글, 포트폴리오, 시장분석, 로그아웃).
  - F4: 375px 스크린샷 2장을 추가했다(상단 로고, 드로어).
  - S6: 페이지의 `window.fetch`를 무기한 대기시킨 뒤 QueryClient `resetQueries()`로 각 컴포넌트의 실제 `isLoading` 분기를 재현해 측정했다.
- 재검토에서 F1, S6, 추가 판정 (1)이 통과로 바뀌었다. 두 모델 모두 S6 측정 방법이 Slow 3G의 대체로 타당하다고 동의했다.

## 기계적 검증 (리뷰어 재실행)

- `pnpm check`(tsc → eslint → design-check → vitest) 종료 코드 0
- eslint 오류 0, 기존 경고 12건
- vitest 129/129 통과

## 검증 목록 판정

| ID | 판정 | 근거 |
|---|---|---|
| F1 | 통과 | 800px에서 로고, 토글, Home, 포트폴리오, 시장분석, 로그아웃 6개가 모두 `:focus-visible`이다. `box-shadow`에 `rgb(255, 255, 255) 0px 0px 0px 2px`가 있다. 스크린샷 6장 |
| F2 | 통과 | 접힌 사이드바에서 Home 링크는 left 8, right 56이고 사이드바는 0~64다. 링 4면이 모두 보인다 |
| F3 | 통과 | 활성 Home(`#16181a` 배경)에서도 흰 링이 보인다 |
| F4 | 통과(문구 정정 완료) | 375px 상단 메뉴 열기와 로고에 흰 링이 보인다. 드로어 안에서 포커스가 갇히고 모든 요소에 흰 링이 보인다. 실제 순서는 DOM 순서(로고 → 닫기 → 네비 → 로그아웃)대로 순환하고, 첫 포커스는 닫기다 |
| F5 | 통과 | F1의 box-shadow 계산값 |
| F6 | 통과 | 마우스 클릭 뒤 `:focus-visible`이 false다 |
| S1 | 통과 | 두 파일 각각 `차트 로딩 중` 0건, `role="status"`와 `motion-reduce:animate-none`이 1건씩 있다 |
| S2 | 통과(대체 측정) | 같은 클래스 문자열로 측정하면 높이 256, sr-only 1×1이다. 실제 Suspense 장면은 미확인이다 |
| S3 | 통과(대체 측정) | `twMerge(base, 'size-8')`의 결과는 `size-8`이다. 기본 24×24, login 32×32 |
| S4 | 미확인(코드 근거) | 두 스피너 모두 `role="status"`와 sr-only 문구 `불러오는 중입니다`를 가진다 |
| S5 | 미확인(코드 근거) | `motion-reduce:animate-none` 규칙이 있다. 에뮬레이션 실측은 없다 |
| S6 | 통과 | 800px: 125 / 144×5 / 448. 375px: 125 / 144×5 / 384. 375px에서 document와 `main` 모두 375/375 |
| S7 | 통과 | `benchmarkCharts.tsx:315`에 `motion-reduce:animate-none`만 추가했다 |
| G1 | 통과 | `src/components/home/`의 hunk는 `@@ -315 +315 @@` 하나다 |
| G2·G3 | 통과 | `ui/`, `styles.css`, routes, `backtesting/`, `lib/`, `interface/`, `vite.config.ts`, `package.json`의 diff 0 |
| G4·G5 | 통과 | `pnpm check` 종료 코드 0 |
| G6·G7 | 통과 | 추적 변경은 `src` 5개와 `docs/decisions.md`다. HEAD는 `13491d2`다 |
| G8 | 미확인(코드 근거) | 차트 옵션·컨테이너 diff 0이다 |
| G9 | 통과 | 375px 드로어 닫힘·열림 모두 document 375/375이고, `main`은 scrollWidth = clientWidth다 |
| G10 | 통과 | `console.`와 `style={{` 추가 0건 |
| 추가 (1)~(3) | 통과 | 증빙 첨부. `FOCUS_RING`과 `ICON_BUTTON_CLASS` 사용처 3곳 확인. `styles.css` diff 0 |

## 지적 사항

| 심각도 | 위치 | 문제 | 처리 |
|---|---|---|---|
| 개선 권장 | `handoff/l-1.md` F4, `02-designer.md` F4 | 기대 순서가 DOM 순서와 다르다 | 정정 완료: "로고 → 닫기 → 네비 3개 → 로그아웃 순환, 첫 포커스는 닫기" |
| 참고 | `gnb.tsx`, `ui/button.tsx` | `cn(buttonVariants({ className }))`의 twMerge가 기본 `ring-ring/50`을 대체한다. 정상 | 없음 |
| 참고 | 스피너·폴백·스켈레톤 | `role="status"`가 중첩되거나 중복되지 않는다(분기가 서로 배타적) | 없음 |
| 참고(범위 밖) | `gnb.tsx` 모바일 상단 로고 | 글자색이 전역 `a` 색(rgb(55,108,213))이다. 변경 전부터 있던 문제다 | 인계 후속 후보 5번에 기록 |

## 기각한 지적

- (GPT, 1차) G6 실패: 미추적 로컬 설정 파일이 있다는 지적. 전역 gitignore 대상이라 기각했고, GPT도 재검토에서 철회했다.

## 두 모델 의견이 갈린 부분

- S2·S3·S4·S5·G8
  - GPT: 인계 기준대로라면 실제 장면을 실측하지 않으면 완료를 막는다고 본다.
  - 리뷰어: 대체 측정 또는 "미확인 + 코드 근거"로 충분하다고 본다. 크기는 고정 클래스로 정해지고, 회귀할 코드 경로가 없다. M-3·M-4와 같은 기준이다.
