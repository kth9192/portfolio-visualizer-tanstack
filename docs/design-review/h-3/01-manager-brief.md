# 01. 매니저 브리프 — H-3 벤치마크 비교 차트의 가독성과 신뢰성

- 작성: manager / 2026-10-20
- 진행 방식: 사용자가 planner 정의를 삭제했다(의도된 삭제). 그래서 1단계 기획을 건너뛰고 designer에게 바로 맡긴다. 기획 근거는 `docs/design/home.md` H-3 문제·개선안과 4절 확인 사항(5·6·7번)이다. 제품 결정은 매니저가 승인 항목으로 정리한다.
- 단계: 디자인 위임 → [승인] 직전에서 멈춤
- designer agent ID: `adbb4e1a64348d7a4` (후속 요청은 이 ID로 이어서 보낸다. 메인 세션이 기록)

## 목표

Home 「벤치마크 비교」 차트에서 사용자가 선이 무엇인지 쉽게 구분하고, 기간·가정을 알고, 숫자를 믿고 읽을 수 있게 한다.

## 범위

- 포함: `src/components/home/benchmarkCharts.tsx`의 차트 옵션(색, 선 모양, 툴바, 축, 0% 기준선, 툴팁, 범례), 부제(기간·가정), 로딩·오류·빈 상태, 높이 지정, 접근성(`aria-label`, 표 보기).
- 제외(디자인 범위 밖, 사실 확인만): 벤치마크가 25-01부터 시작하는 문제(확인 사항 5), `useMonthlySeries.ts`의 로직. 이번 범위에 넣을지는 승인 항목으로 올린다.
- 제외: `lineChart.tsx`의 기본값 변경. 다른 화면에서도 쓰므로 Home 옵션에서만 덮어쓴다. H-2, M-2 이하 항목.
- 문제 10(성장 중심형 비중 합 0.95)은 커밋 6acd45c에서 고쳤다. 코드에서 TLT 0.1, 합 1.0인 것을 확인했다.

## 이미 정해진 규칙

- `docs/research.md` 「스타일 시스템」, `docs/decisions.md` 2026-10-19
  - 미국식 색(상승 `green-700`, 하락 `red-700`), 새 토큰 없음
  - 차트는 light. 툴팁은 `bg-card border border-border rounded-lg`, grid는 `#e2e2e7`
  - 무채색 하드코딩·`style={{}}` 금지. 차트 옵션의 JS 값은 `twColor` 또는 `getComputedStyle`
  - 금액·퍼센트 표기 정본은 `utils.ts`의 `formatSignedPercent`

## 코드로 확인한 현재 상태와 home.md와 다른 점

매니저가 2026-10-20에 코드를 읽어 확인했다. 브라우저 확인은 하지 않았다.

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | 색 순서 | `red, blue, green, purple, orange, indigo, pink, teal` | 같다(`benchmarkCharts.tsx` 122~134행, 시리즈 인덱스로 배정) | 일치 |
| 2 | 벤치마크 무채색 | `foreground`와 `gray-500` 둘 다 "`twColor`에 이미 존재" | `twColor`에 **`foreground` 키가 없다**. 없는 키를 넣으면 `#000000`이 반환된다. `gray-500`(#6b7280)만 있다 | **차이 A** |
| 3 | `twColor` 값 | Tailwind 이름 그대로라고 전제 | `green-500`이 `#10b981`이다. 이 값은 Tailwind `emerald-500`이고 `green-500`(#22c55e)과 다르다. `green-700`·`red-700` 키는 없다 | **차이 B** |
| 4 | 툴바 | `show: true`, 줌·패닝 | 같다. 기본값(`lineChart.tsx`)도 `toolbar.show: true`, `zoom.enabled: true` | 일치 |
| 5 | y축·툴팁 값 | `toFixed(2)%`, 부호 없음 | 같다. 툴팁 `custom`은 정렬하지 않는다. `tooltip.x.format`은 `yyyy-MM-dd`인데 `custom`은 `yyyy-MM`을 쓴다 | 일치(작은 중복 있음) |
| 6 | 툴팁 HTML | (언급 없음) | `rounded-xl`을 쓴다. research 기준은 `rounded-lg`다. 색 점과 값 글자에 `style="color:..."`로 시리즈 색을 넣는다. 그래서 값 글자색이 `yellow`·`teal` 같은 밝은 색이면 흰 배경에서 대비가 낮을 수 있다(*추정*) | **차이 C** |
| 7 | 높이 | 옵션 `400`, 컨테이너 `h-80` | 같다. 여기에 `LineChart`가 `ReactApexChart`에 `height="100%"` prop을 따로 넘긴다. 무엇이 이기는지는 미확인(*가설*) | 일치 + 보강 |
| 8 | 오류·로딩 | `<p>error</p>`, 스피너 `p-12` | 같다. 프리셋 시리즈(`useMonthlySeries`)에는 로딩·오류 상태가 따로 없다. 데이터가 오기 전에는 `[]`를 반환해 벤치마크만 그려진다 | 일치 |
| 9 | 시리즈 이름 | (언급 없음) | 프리셋 시리즈 이름은 `series[0]?.name`이다. 공통 월이 0개인 프리셋은 이름 `undefined`, 데이터 `[]`로 들어간다. 이때 색 인덱스도 밀린다 | **차이 D** |
| 10 | 기준 시점 | (언급 없음) | 벤치마크는 **자기 첫 달 종가**를 기준(0%)으로 잡는다. 프리셋은 **구성 자산의 공통 첫 달**을 기준으로 잡는다. 벤치마크가 25-01부터 있으면 벤치마크는 25-01=0%, 프리셋은 그 전 달=0%가 되어 시작점이 달라진다 | **차이 E (신뢰성)** |
| 11 | `forEach` 안 `return` | 인덱스가 어긋날 수 있다(*추정*) | `getCommonMonths`(`backtestCalculator.ts` 212~230행)가 **모든 자산 가격이 0보다 큰 달만** 남긴다. 그래서 71행·101행의 `return`은 지금 흐름에서는 실행되지 않는다(코드 판독). 위험은 낮지만 방어 코드가 결과를 조용히 빼는 구조는 남아 있다 | **차이 F (위험 하향)** |
| 12 | 리밸런싱 가정 | 확인 사항 7: 의도 불명 | `calculateCumulative`는 hook 인자 `MONTHLY`를 쓴다. 프리셋의 `rebalanceFrequency`(대부분 `QUARTERLY`, 은퇴자 안전형 `SEMIANNUALLY`)는 계산에 쓰이지 않는다. 즉 차트는 **모든 프리셋을 월 1회 리밸런싱**으로 그린다. 프리셋 카드에 다른 주기가 적혀 있다면 차트와 맞지 않는다(*추정*, 카드 표기 미확인) | 확인 |
| 13 | 초기 금액 | `1000000`, 단위 미표기 | 같다. 누적 수익률(%)이라 금액은 결과에 영향이 없다 | 일치 |
| 14 | 기간 | 최근 3년 | 벤치마크는 `subYears(new Date(), 3)`이다. `useMonthlySeries`는 fetch에 인자 `startDate`를 쓰지 않고 내부에서 `startOfDay(subYears(new Date(), 3))`을 다시 만든다. 필터에는 인자를 쓴다. 지금 값은 같다 | 일치(구조 메모) |
| 15 | 개발 로그 | `console.log('filteredData')` | 같다(183행) | 일치 |

- `rebalanceFrequency`가 주기별로 실제로 다르게 동작하는지(`checkRebalanceCondition`)는 이번 범위에서 읽지 않았다.

## designer 위임 메시지 (원문)

> 결과는 `02-designer.md`에 받는다.

```
목표: Home「벤치마크 비교」차트(src/components/home/benchmarkCharts.tsx)에서 사용자가 선을 쉽게 구분하고, 기간·가정을 알고, 숫자를 믿고 읽을 수 있게 하는 디자인 명세를 작성한다. 구현자가 추가 질문 없이 작업하고, 리뷰어(gpt-reviewer, 코드 수정 없이 교차 검토)가 항목별로 통과/실패를 판정할 수 있어야 한다. 이번에는 기획 단계가 없다. docs/design/home.md H-3의 문제·개선안이 요구사항의 근거다.

근거 자료(먼저 읽기):
- docs/design-review/h-3/01-manager-brief.md — 매니저가 코드에서 확인한 현재 상태와 home.md와 다른 점(차이 A~F, 12번 리밸런싱). 반드시 반영
- docs/design/home.md — H-3 전체, 4절 확인 사항 5·6·7
- docs/research.md 「스타일 시스템」, docs/decisions.md
- 형식 참고: docs/design-review/h-2/04-designer.md (상태표, 예시 표, 10절 검증 체크리스트 형식)
- 코드: src/components/home/benchmarkCharts.tsx, src/components/chart/lineChart.tsx, src/lib/hooks/useMonthlySeries.ts, src/lib/data/portfolioPreset.ts, src/lib/resource.ts(twColor, BENCHMARK_TICKERS), src/lib/backtestCalculator.ts(getCommonMonths), src/lib/utils.ts(formatSignedPercent), scripts/design-check.mjs, src/styles.css

확정된 규칙(바꾸지 말 것):
- 미국식 의미색(상승 green-700, 하락 red-700). 차트 계열 색에 red/green 계열을 쓰지 않는다(의미색 충돌 방지). 새 토큰 없음
- 차트 light. 툴팁 bg-card border border-border rounded-lg, shadow 없음. grid #e2e2e7
- 무채색 하드코딩(Tailwind 클래스)·style={{}} 금지. 차트 옵션의 JS 색은 twColor 또는 getComputedStyle. twColor에 키를 추가해야 하면 "resource.ts 변경"으로 명시하고 값(hex)과 근거를 적는다(새 디자인 토큰이 아니라 기존 매핑 확장으로 본다)
- 퍼센트 표기는 utils.ts formatSignedPercent 규칙(+12.34%, 반올림 0은 0.00%)
- lineChart.tsx의 기본값은 바꾸지 않는다(다른 화면 사용). Home 옵션에서만 덮어쓴다

범위:
- 포함: 계열 색·선 모양(벤치마크 vs 프리셋 구분), 툴바, y축 눈금·0% 기준선, 툴팁(부호·정렬·벤치마크 표시·날짜), 범례, 제목 부제(기간·가정 문구), 로딩·오류·빈 상태, 높이 지정 일원화, 접근성(role/aria-label 요약, 표 보기 Collapsible), 툴팁 HTML의 rounded-xl 정정과 값 글자색 대비(차이 C), 시리즈 이름 undefined/빈 시리즈 처리(차이 D)의 표시 규칙
- 제외(데이터·로직): 벤치마크 시작 시점(확인 사항 5), 기준 시점 불일치(차이 E)의 계산 수정, 리밸런싱 주기(12번)의 계산 수정, useMonthlySeries의 forEach return(차이 F). 이들은 사실과 영향만 적고, "이번 범위에 넣을 경우 화면이 어떻게 달라지는지"를 짧게 메모한다. 결정은 사용자 몫
- 제외: H-2, M-2 이하, 다른 화면 차트

결정이 필요한 지점(명세에서 안을 제시하고 추천을 붙여라. 결정은 사용자 몫):
- (a) 기본 표시 계열: 8개 전부 vs 일부(예: 벤치마크 2 + 프리셋 일부), 나머지는 범례 토글(확인 사항 6)
- (b) 부제 가정 문구: 코드상 모든 프리셋이 월 1회 리밸런싱으로 계산된다(12번). 문구를 현재 계산에 맞출지, 프리셋별 주기로 계산을 바꾸는 전제로 쓸지(확인 사항 7)
- (c) 벤치마크 무채색: twColor에 foreground가 없다(차이 A). gray-500만 쓸지, getComputedStyle로 --foreground를 읽을지, twColor에 키를 추가할지
- (d) 표 보기에 최대 낙폭 포함 여부(데이터 가용성 확인)
- 그 외 네가 찾은 결정 지점

명세에 반드시 담을 것:
1. 계열별 표: 계열 이름, 색(키와 hex), 선 모양(dashArray), 굵기, 순서. 시리즈 인덱스가 아니라 이름으로 색을 매핑해 빈 시리즈가 있어도 색이 밀리지 않게 하는 규칙
2. 색 대비·구분: 각 계열 색의 흰 배경 대비(계산값), 인접 색 구분 근거, 색약 고려(선 모양 보조)
3. 옵션 명세: 바꿀 ApexCharts 옵션 키와 값(toolbar, zoom, yaxis.labels.formatter, annotations.yaxis, legend, stroke, tooltip.custom). 확인 안 한 ApexCharts 동작은 (가설)
4. 툴팁 명세: HTML 구조, 클래스, 정렬, "(벤치마크)" 접미, 값 표기 예시, 값 글자색 처리(대비 미달 색은 글자에 쓰지 않는 등)
5. 상태별 표: 로딩, 벤치마크 오류, 프리셋 데이터 없음/지연, 일부 시리즈 빈 데이터, 전체 빈 데이터 — 각각 보이는 화면·문구·높이
6. 문구 확정안: 제목, 부제, 빈·오류 문구, aria-label 템플릿(값을 어떻게 채우는지)
7. 표 보기(Collapsible): 열, 정렬, 값 형식, 모바일 열 수
8. 예시 표: 툴팁 값·y축 눈금·aria-label 생성 입력→기대 출력. 테스트로 옮길 수 있게
9. 검증 체크리스트(H-2 04 10절 형식): 요구사항 ID마다 (a) 완료 기준 (b) 확인 방법(grep, 800px 브라우저, 접근성 트리, design-check, pnpm check 등) (c) 통과 조건. 회귀 항목(lineChart.tsx 미변경, 다른 화면 차트 불변, design-check·pnpm check 통과, 범위 밖 로직 파일 diff 0 등) 포함. gpt-reviewer가 이 표만으로 판정할 수 있어야 한다
10. 구현 작업 단위(파일 단위, 같은 파일 두 작업 금지, 의존 순서)
11. 확인 필요 사항(추정·가설 목록), home.md H-3 갱신 시 바꿀 문장표
12. 375px: 이번 검증 기준을 정하라(H-1로 사이드바는 정리됐다. 차트 영역이 375px에서 어떻게 보여야 하는지, M-2와 무관하므로 검증 가능하면 포함)

산출물: docs/design-review/h-3/02-designer.md 에 직접 저장(한국어). 저장이 거부되면 같은 내용을 회신 텍스트로 전부 돌려줘. 다른 파일은 수정하지 마라(코드·home.md·research.md 수정 금지).

제약: 확인하지 않은 브라우저·라이브러리 동작은 (추정)/(가설), 계산 수치는 (계산값)으로 표시. 회신에는 저장 여부, 핵심 선택, 결정 지점별 추천, 미해결 사항을 짧게 요약.
```
