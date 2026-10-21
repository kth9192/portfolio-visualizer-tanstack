# 01. 매니저 브리프 — M-2 시장 현황 캐러셀: 이중 조작·보이는 스크롤바

- 작성: manager / 2026-10-20
- 진행 방식: H-4와 같다. 기획 단계는 생략하고 designer를 새로 부른다. 사용자가 정한 순서(H-5+M-1 → H-4 → M-2)의 마지막 작업이다.
- designer agent ID: `a908de5ea2cd29bed` (2026-10-20 새로 호출). 이 작업 안의 재요청은 이 ID로 SendMessage한다.

## 목표

Home 「시장 현황」 캐러셀을 마우스·키보드·터치 어느 방식으로든 한 가지 분명한 방법으로 넘길 수 있게 한다. 페이지 세로 스크롤을 막지 않고, 375px에서도 넘치지 않게 하며, 로딩·오류 상태를 다른 Home 카드와 같은 형식으로 맞춘다.

## 범위

- 포함
  - home.md M-2 개선안 전체
    - `scrollbar-hide` 누락
    - 이전/다음 버튼의 위치와 `aria-label`
    - 카드 폭 `w-[280px] sm:w-[320px]`
    - 컨테이너의 `region`·`tabIndex`·포커스 링
    - 세로 휠을 가로 스크롤로 바꾸는 동작(확인 사항 10)
    - 오류 원문 노출
    - 로딩 스켈레톤
  - H-2에서 미룬 375px 검증. 기준은 `docs/design-review/h-2/04-designer.md` 3.2 카드 구조다.
  - H-4에서 넘어온 확인 사항 8의 TrendList 구간. 로딩 중 4×4px 스피너만 들어 있는 101px 빈 박스이며, 재현 기록은 `docs/design-review/h-4/summary.md`에 있다.
- 제외
  - H-2 카드 내부(숫자 표기·색·부제·R10/R11·sr-only 낱말)
  - 다른 Home 카드, 다른 화면
- 결정 지점
  - `src/styles.css`에 유틸리티를 추가할지. 앞선 작업들에서는 수정 금지였다.
  - `src/lib/hooks/useHorizontalScroll.ts`의 로직(휠·드래그)을 바꿀지

## 확정 규칙

- `docs/research.md` 「스타일 시스템」, `docs/decisions.md`
  - Button은 `rounded-full`, Card는 `rounded-lg`
  - 무채색 하드코딩·`style={{}}` 금지, 새 토큰 없음
  - 미국식 의미색
  - H-3·H-4 오류 카드 형식: 제목 `text-foreground`, 원문 비노출, `다시 시도`
  - H-4 로딩 카드 형식: `role="status"`, `animate-pulse motion-reduce:animate-none`

## 코드로 확인한 현재 상태와 home.md와 다른 점

매니저가 2026-10-20에 코드를 읽어 확인했다. 브라우저는 보지 않았다.

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | `scrollbar-hide` | 정의 없음 | 그대로다. `src/` 안의 사용처는 `trendList.tsx` 180행 하나뿐이고, `@utility` 정의는 0건이다(grep) | 일치 |
| 2 | 세로 휠 | `preventDefault`로 페이지 세로 스크롤을 막는다(*추정*) | 코드상 그렇다. `deltaY`가 `deltaX`보다 크면 항상 `preventDefault` 후 `scrollLeft += deltaY`를 실행한다(`useHorizontalScroll.ts` 24~28행). 캐러셀이 끝에 닿아 더 갈 곳이 없을 때도 막는다(코드 판독) | 일치 + 보강 |
| 3 | 드래그 | (언급 없음) | 카드 `li`에 `onMouseDown={(e) => e.stopPropagation()}`이 있다(209행). 그래서 **카드 위에서는 드래그가 시작되지 않고**, 카드 사이 16px 틈에서만 시작된다(코드 판독). 컨테이너와 `ol` 두 곳에 `handleMouseDown`이 붙어 있다. 커서는 컨테이너 전체가 `cursor-grab`이다. 즉 손 모양 커서와 실제 동작이 맞지 않는다. 터치는 네이티브 스크롤에 의존한다 | **차이 A** |
| 4 | 버튼 | 제목 아래 별도 줄, `aria-label` 없음 | 그대로다(157~176행). `size="icon"`(48px)을 `className="h-8 w-8"`으로 덮어 32px이다. WCAG 2.2 최소 24px은 넘지만 Button 체계의 크기와 다르다 | 일치 + 보강 |
| 5 | 넘기는 양 | (언급 없음) | `scrollTo` 기본값은 320px이다. 카드 한 장의 실제 간격은 320 + gap 16 = 336px이라서, 넘길 때마다 16px씩 어긋난다(계산값). 카드 폭을 280으로 바꾸면 차이가 더 커진다 | **차이 B** |
| 6 | 상태 갱신 | (언급 없음) | `checkScrollability`가 메모되지 않은 함수인데 `useEffect` 의존성에 들어 있다(126~129행). 그래서 렌더마다 effect가 다시 실행된다(코드 판독, 같은 값이면 React가 갱신을 건너뛰므로 무한 루프는 아님). `scrollLeft < scrollWidth - clientWidth`에 허용 오차가 없어 소수점 스크롤에서 끝에 닿아도 오른쪽 버튼이 계속 켜져 있을 수 있다(*추정*) | **차이 C** |
| 7 | 로딩 | 스피너 `p-12` 박스 | 그대로다(184~187행). H-4 재현 결과, 크기 없는 4×4px 스피너만 든 101px 빈 박스였다 | 일치(확인 사항 8) |
| 8 | 오류 | `<p>{trendsError.message}</p>` | 그대로다(188~189행) | 일치 |
| 9 | 컨테이너 | 포커스 불가 | 그대로다. `region`·`tabIndex`·`aria-label`이 없다 | 일치 |
| 10 | 카드 폭 | `w-[320px]` 고정, 모바일 콘텐츠 폭보다 넓다 | 그대로다(206행). TrendList는 카드 컨테이너 없이 `PageContainer`(`p-4`)에 바로 들어간다. 375px에서 가용 폭은 약 343px이다(계산값) | 일치 |
| 11 | 훅 사용처 | — | `useHorizontalScroll`은 `trendList.tsx`에서만 쓴다(grep). 훅을 바꿔도 다른 화면에는 영향이 없다 | 결정에 참고 |
| 12 | 페이지 가로 넘침 | 앞선 작업들은 M-2 요인 때문에 판정에서 제외 | 캐러셀 자체가 `overflow-x-auto`라 내부 넘침은 정상이다. 페이지 넘침은 다른 요인을 함께 봐야 판정할 수 있다 | designer 검토 |

## designer 위임 메시지 (요지)

- 목표·근거·범위·확정 규칙은 위와 같다.
- 결정 지점
  - (a) `styles.css` 유틸리티 추가 vs 대안(Tailwind 임의 속성 `[scrollbar-width:none]` 등)
  - (b) 휠 처리: 제거 / Shift+휠만 / 끝에서는 통과
  - (c) 드래그 유지 여부(차이 A)
  - (d) 버튼 위치·크기
  - (e) 넘기는 양 규칙(차이 B)
  - (f) 스크롤 스냅
  - (g) 페이지 전체 가로 넘침을 판정에 넣을지
  - 그 외
- 산출물: `02-designer.md`. 체크리스트, 테스트 예시, 800·375 기준(카드와 페이지), 파일 단위 작업 목록, 멈춤 조건.
