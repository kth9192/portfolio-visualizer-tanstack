# 04. gpt-reviewer 검토 — M-2 구현

- 검토: gpt-reviewer (agent ID `aff98d1e194051d78`), 2026-10-20~21. GPT session id `01a158e1-3f54-7223-8693-1c7407044dec`(1차·재검토 모두 이 대화)
- 저장: 메인 세션
- 기준: `02-designer.md` 11절(C·I·S·W·H·T·D, G1~G12), `docs/handoff/m-2.md` T6 추가 판정, 기준 커밋 92305b6

## 1차: 코드 결함 0, 근거 부족으로 재검토 필요

| 항목 | 판정 | 조치 |
|---|---|---|
| ① 스크롤 컨테이너 `relative` 추가 | 타당(두 모델) | 유지. absolute `sr-only`가 위치 기준 조상 밖이면 overflow 컨테이너에 잘리지 않는 CSS 규칙대로의 동작 |
| ② effect 안 `update()` 직접 호출 | 타당(두 모델) | 유지(명세 4.3 그대로) |
| ③ ←/→ `onKeyDown`(명세 5.1 대체안) | 근거 부적절(두 모델). K2 실패가 확인되지 않음 | 표시된 창에서 네이티브 K2를 판정했고 통과해 **제거했다** |
| ③ 보조: 조합키까지 `preventDefault` | 개선 권장(Claude만) | 핸들러를 제거해 해소 |
| 훅 주석이 사실과 다름 | 참고 | 바로잡음 |
| 브라우저 근거 부족 | 다수 미확인 | 표시된 창에서 다시 측정(`summary.md` 「표시된 창에서 다시 확인」) |

## 재검토: 코드 반영 가능(심각 0, 개선 권장 0)

- ③ 해소, C7 통과(두 파일 `preventDefault`·`onKeyDown` 0건). G1·G2 다시 확인(H-2 카드 내부 hunk 0).
- 실제 smooth·키·휠로 보강해 통과: I1, I6, I7, I8, C5, C6, C10·I4, H1(로딩·정상, 800·375).
- I5 왕복(재검토 뒤 메인 세션이 측정): ArrowRight 3회 → ArrowLeft 3회에서 `scrollLeft` 0 → 296 → 592 → 888 → 592 → 296 → 0. 처음에서는 "이전"이 `aria-disabled`.

## 남은 미확인 (측정 도구 한계)

이 세션의 브라우저 도구로는 요청 차단(CDP `Network.setBlockedURLs`), 미디어 에뮬레이션(`prefers-reduced-motion`), 터치 스와이프 입력, Shift 조합 휠 입력을 만들 수 없어 측정하지 못했다.

| 항목 | 상태 | 코드 근거 |
|---|---|---|
| S2 오류 화면, S3 다시 시도 | 미확인 | `role="alert"` 카드, 원문 비노출, `refetch`. query-core 5.100.10 `fetchState`는 데이터가 없으면 `pending`이 되어 스켈레톤으로 전환(리뷰어가 라이브러리 소스로 확인) |
| I10 reduced-motion 실제 미디어 | 미확인 | `matchMedia` 흉내로 즉시 이동 경로는 확인. 스켈레톤의 `motion-reduce:animate-none` 클래스는 코드에 있음 |
| I3 터치(DevTools 에뮬레이션) | 미확인 | `touch-pan-x`·`touch-none` 0건(세로 스와이프를 막지 않음) |
| I2 Shift+휠 | 미확인(보고만 하는 항목) | 가로 휠은 캐러셀로 336 이동 확인. Shift 변환은 브라우저 기본 동작 |
| G10 다른 Home 카드 스크린샷 비교 | 미확인 | 다른 Home 컴포넌트·`ui/*`·쿼리 diff 0, `styles.css`는 trendList만 쓰는 `@utility` 추가뿐이라 영향 경로 없음 |

## 두 모델 의견이 갈린 점

- I2·G10: GPT는 "완료 불가", 리뷰어는 "측정 권장이지만 수용 가능"(I2는 보고 항목, G10은 영향 경로가 코드상 없음). 위 표대로 미확인으로 기록하고 진행했다.
