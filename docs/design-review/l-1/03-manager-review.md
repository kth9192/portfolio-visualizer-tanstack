# 03. 매니저 검토 — designer 명세 (L-1)

- 작성: manager / 2026-10-21
- 대상: `02-designer.md`
  - designer `a3ca959e719acd38d`가 작성했다.
  - 메인 세션이 designer를 직접 재개해 저장했다. 이 매니저 세션에서 보낸 SendMessage 두 번의 회신은 받지 못했다.
- 판정: **통과, 재요청 없음.** 줄 번호와 측정 기준에 잘못된 곳이 있어 3절 정오표로 바로잡는다. 이 정오표는 인계 문서에도 옮긴다.

## 1. 검토 기준별 결과

| 기준 | 결과 | 비고 |
|---|---|---|
| home.md L-1 3개 항목 | 모두 다룸 | 1번(스켈레톤)은 이미 해결된 상태를 근거로 a1을 택하고 차트 폴백만 정리했다. 2번(스피너)과 3번(사이드바 포커스)도 다뤘다 |
| 결정 지점 1~4 근거 | 충분 | 각 안에 장단점과 추천이 있다. (d)에는 대비 계산이 붙어 있다 |
| 승인된 형식 보존 | 준수 | Home 로딩 높이는 바꾸지 않는다(S6: 125·144·384/448px). 벤치마크는 `motion-reduce` 한 줄만 바꾼다(G1) |
| 확정 규칙 | 준수 | 새 토큰 없음(`sidebar-foreground`·`sidebar-ring`은 기존 토큰). `ui/*`·`styles.css` diff 0. 무채색 하드코딩 없음 |
| 범위 이탈 | 결정 필요 1건 | 차트 폴백(b2)은 Home 밖 3개 화면(`portfolioMetrics`, `portfolio/$id`, `portfolioBuilder`)의 모양을 바꾼다. 높이 `h-64`는 그대로다. 승인 항목으로 올린다 |
| 추정 표시 | 양호 | `twMerge` 우선순위, `sr-only` span이 스피너 모양에 주는 영향, 링 잘림을 (가설)로 표시하고 체크 항목으로 확인하게 했다 |

## 2. 매니저 검산 (코드·계산)

- **대비 계산을 재현했고 일치한다**(WCAG 상대 휘도, 매니저 손계산)
  - `#494fdf`: L ≈ 0.1234 → 검정 위 (0.1234+0.05)/0.05 = **3.47**, `#16181a`(L ≈ 0.0090) 위 0.1734/0.0590 = **2.94**
  - 흰색: 검정 위 **21.0**, `#16181a` 위 1.05/0.0590 = **17.8**
  - `#494fdf` 50%를 검정 위에 sRGB로 합성: ≈ `#25286f`, L ≈ 0.0306 → **1.61**(`#16181a` 위 1.37)
  - 단, 브라우저가 실제로 이 색으로 링을 그리는지는 F1 스크린샷으로 확인한다(*가설*).
- **portfolioMetrics 스피너 4×4px 주장은 코드와 맞는다.** `portfolioMetrics.tsx` 273~275행의 부모는 `flex justify-center items-center … p-6`이고, `CustomSpinner className=" my-6"`이다. 자식은 내용과 크기 클래스가 없는 `div`에 `border-2`만 있다. 따라서 flex 항목의 크기는 테두리 합 4×4px다(계산값). H-4에서 측정한 TrendList 스피너 4×4px와 같은 구조다.
- `benchmarkCharts.tsx` 315행에만 `motion-reduce:animate-none`이 없다는 점을 grep으로 확인했다. `trendList.tsx` 197행과 `portfolioList.tsx` 45행에는 있다.
- `gnb.tsx`에 포커스 클래스가 0건이라는 점도 확인했다(grep `focus` 0건).

## 3. 정오표 (내용 변경 없음, 위치·기준 정정)

| 명세 위치 | 적힌 것 | 바른 것 |
|---|---|---|
| 4.4 표 로그아웃 | `gnb.tsx` 96~103행 | 99~107행(`Button` 여는 태그부터 `className` 끝까지) |
| 4.4 표 사이드바 토글 | "135·149행 `ICON_BUTTON_CLASS`(상수)" | 상수 정의는 **116~117행**이다. 사용처는 146행(토글), 161행(모바일 메뉴 열기), 185행(드로어 닫기)이다. 상수 한 곳만 바꾸면 세 버튼에 모두 반영된다 |
| 6.2 G9 가로 스크롤 | `document.documentElement.scrollWidth <= innerWidth` | M-2에서 정한 판정 기준을 따른다. **`main.scrollWidth <= main.clientWidth`**와 `document` 측정을 함께 본다(세로 스크롤 주체는 `_authenticated.tsx`의 `main`이다). 375px에서 드로어를 연 상태와 닫은 상태 모두 측정한다 |

## 4. 사용자 결정으로 올릴 것

- (a) a1, (b) b2, (c) 기본 `size-6` + `role="status"`, (d) d2(대안 d1)
- 스피너에 `motion-reduce`를 넣지 않는 안(회전 유지)
- 접힌 사이드바 툴팁의 키보드 포커스는 이번에 다루지 않는다(`sr-only` 이름이 이미 있다)
- b2의 Home 밖 영향: 모양과 접근성만 바뀌고 높이는 그대로다

## 5. 인계 메모

- 작업: W1 `gnb.tsx`, W2 `lineChart.tsx`, W3 `pieChart.tsx`, W4 `customSpinner.tsx`, W5 `benchmarkCharts.tsx` 315행. 파일이 서로 달라 병렬로 할 수 있다. 이후 W6 검증 → gpt-reviewer → 문서 갱신(9절 문장표) 순서로 진행한다.
- 기준 커밋은 `13491d2`다. 검증 폭은 800px과 375px(드로어 포함)이고, `main` 넘침도 본다(정오표 G9).
- 멈춤 조건: 7절 4개를 따른다.

## 6. 재요청

없음. 정오표 3건은 인계 문서에서 반영하므로 designer에게 다시 요청하지 않는다.
