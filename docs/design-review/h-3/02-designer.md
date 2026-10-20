# 02. designer 결과 — H-3 벤치마크 비교 차트 디자인 명세

- 작성: designer (2026-10-20)
- 근거(우선순위 순): 사용자 확정 규칙(위임 메시지) > `01-manager-brief.md`(차이 A~F, 12번) > `docs/design/home.md` H-3·4절 5·6·7 > `docs/research.md`「스타일 시스템」> 코드·라이브러리 소스
- 확인 수준: **코드와 `node_modules` 소스, 스크래치 계산만 봤다. 브라우저·스크린리더는 보지 않았다.** 확인하지 못한 동작은 (추정)/(가설), 수치 계산은 (계산값), 소스를 읽어 확인한 것은 (코드 확인)으로 표시한다.
- 이 문서는 명세다. 코드·`home.md`·`research.md`는 고치지 않았다. 새 디자인 토큰 없음. `twColor` 키 추가 6개는 "resource.ts 변경"으로 6절에 값과 근거를 적었다.

## 1. 요약

1. **8개 선은 색만으로 구분할 수 없다(계산값).** 후보 팔레트(red/green 제외, 흰 배경 3:1 이상)에서 6개 색을 골라도 색약 시뮬레이션 최소 색차가 9.3이다. 기본 5개(벤치마크 2 + 포트폴리오 3)는 최소 23.7이다. 그래서 (1) 벤치마크는 무채색 점선, 포트폴리오는 색 실선, (2) 기본 표시는 5개, 나머지 3개는 범례로 켠다(ApexCharts 5.11 `series[].hidden`, 코드 확인)를 추천한다. 결정은 사용자 몫이다.
2. **툴팁 숫자가 틀릴 수 있다(코드 확인).** ApexCharts는 호버한 계열의 `dataPointIndex`를 그대로 넘기는데, 현재 `custom`은 모든 계열에 같은 인덱스를 쓴다. 벤치마크가 25-01부터 시작해 길이가 다르면 다른 달의 값이 한 줄에 나란히 보인다. 값은 **월(x) 타임스탬프로 찾아야** 한다. 부호·정렬·`(벤치마크)` 접미·값 글자색(시리즈 색 → `text-foreground`)도 함께 고친다.
3. **기간·가정·시작 시점이 화면에 없다.** 제목은 "벤치마크 비교"뿐이고, 계열마다 시작 달이 달라도(차이 E) 알릴 길이 없다. 부제 2줄과 차트 아래 알림 줄을 두고, 에러는 `<p>error</p>` 대신 높이가 같은 카드로 바꾼다. `role="img"` 래퍼는 쓰지 않는다 — ApexCharts 5가 이미 SVG에 `role="application"`·범례 버튼·키보드 이동을 넣어, `role="img"`로 감싸면 그것들이 접근성 트리에서 사라진다(코드 확인). 대신 `chart.accessibility.description`을 쓴다.

## 2. 현재 상태와 새로 확인한 사실

`01-manager-brief.md` 표(차이 A~F, 12번)는 그대로 반영한다. 아래는 이번에 추가로 확인한 것이다.

| # | 사실 | 근거 | 영향 |
|---|---|---|---|
| N1 | `react-apexcharts`는 prop `height="100%"`를 `options.chart.height`보다 우선 적용한다. 옵션의 `400`은 죽은 값이다 | `react-apexcharts/dist/react-apexcharts.esm.js`: `l(O,{chart:{type,height:d,width:p},series})` (코드 확인) | 높이는 컨테이너 한 곳에서만 정해진다. 실제 렌더 높이는 `h-80`=320px일 것(추정, 100%가 부모 높이를 따르는지 미확인) |
| N2 | 래퍼는 옵션을 깊은 비교(`y`)하되 **함수는 `===`로 비교**한다. 옵션 안의 함수가 렌더마다 새로 만들어지면 매 렌더 `updateOptions`가 호출된다 | 같은 파일 `y()` (코드 확인) | 부모가 리렌더할 때마다 차트가 다시 그려지고 범례 토글 상태가 초기화될 수 있다(가설). 현재 코드는 옵션 객체·`formatter`·`custom`이 모두 인라인이다 |
| N3 | 공유 툴팁에서 계열 길이가 다르면(`isInitialSeriesSameLen` 거짓) Apex가 잡은 계열의 `j`만으로 `custom`을 부른다 | `apexcharts/src/modules/tooltip/Tooltip.js` `handleStickyCapturedSeries`, `Labels.js` `handleCustomTooltip` (코드 확인) | `series[idx][dataPointIndex]`로 다른 계열을 읽으면 다른 달 값이 나온다. 벤치마크 시작이 25-01이면 실제로 길이가 다르다(데이터는 미확인) |
| N4 | ApexCharts 5.11은 접근성을 기본 제공한다: SVG `role="application"` + `aria-label`(= `chart.accessibility.description`이 있으면 그 문장), `<title>`/`<desc>`, 범례 항목 `role="button" tabindex="0" aria-pressed`, 화살표 키 데이터 이동, `aria-live` 상태 영역 | `modules/Core.js`, `modules/legend/Legend.js`, `modules/accessibility/KeyboardNavigation.js` (코드 확인) | home.md의 `role="img"` 래퍼는 자식을 장식 처리해 이 기능을 막는다. 범례 `aria-label`은 영어 고정 문장("..., visible. Press Enter or Space to toggle.")이다(코드 확인, 변경 불가) |
| N5 | `series[].hidden: true`로 처음부터 숨길 수 있다 | `apexcharts/types/apexcharts.d.ts` 610행, `src/apexcharts.js` 252행 `if (s.hidden)` (코드 확인) | (a) 일부 계열 기본 표시를 이벤트 없이 구현할 수 있다. 숨긴 계열이 `w.globals.collapsedSeriesIndices`에 들어가는 시점은 (가설) |
| N6 | `stroke.dashArray`는 계열별 **숫자**다(SVG `stroke-dasharray`에 그대로 들어가 N칸 선 + N칸 공백). 배열 `[6,4]`는 "계열0=6, 계열1=4"로 읽힌다 | `types/apexcharts.d.ts` `dashArray?: number \| number[]`, `Graphics.js` (코드 확인) | home.md의 `dashArray: [6, 4]`는 "VTI는 6, QQQ는 4"가 된다. 이 명세는 계열별 숫자로 확정한다 |
| N7 | x값은 `new Date('YYYY-MM-01').getTime()` = **UTC 자정**이다(예: `2025-01` → `1735689600000`, 계산값). 현재 축은 `datetimeUTC: false`(로컬 시각), 툴팁은 `date-fns format`(로컬 시각) | `benchmarkCharts.tsx` 72·92·145·164행 | UTC- 시간대에서는 월 라벨이 한 달 앞서 보인다(추정, 미재현. KST에서는 문제 없음) |
| N8 | `LineChart`의 Suspense 폴백(`h-64 animate-pulse bg-muted rounded` "차트 로딩 중...")은 `containerClass` **밖**에 렌더된다 | `lineChart.tsx` 46~52행 | 스켈레톤 → 폴백(256px) → 차트로 높이가 바뀐다. `lineChart.tsx`는 못 고치므로 바깥 래퍼가 높이를 쥐어야 한다 |
| N9 | Home 컴포넌트 어디에도 프리셋의 리밸런싱 주기를 표시하지 않는다(`grep 리밸런싱\|rebalanceFrequency src/components/home/`는 `benchmarkCharts.tsx` 두 줄뿐) | grep (코드 확인) | 12번의 "카드와 차트 불일치"는 Home에서는 보이지 않는다. 상세·백테스트 화면에서 프리셋 값을 쓰는 경우는 미확인 |
| N10 | 벤치마크는 `benchmark_data.close`, 프리셋은 `adj_close`(수정 종가)로 계산한다. `close`가 수정 종가인지(배당 반영) 코드에서 확인하지 못했다 | `benchmarkCharts.tsx` 60·69행, `backtestCalculator.ts` `createMonthPriceMap` | 두 선의 가격 기준이 다르면 배당만큼 벤치마크가 낮게 보인다(가설). 확인 필요 사항 6번 |
| N11 | `twColor`의 반환 기본값이 `#000000`이라 없는 키는 조용히 검정이 된다(차이 A의 원인) | `resource.ts` | 새 키를 넣을 때 테스트로 보증한다(B1 항목) |
| N12 | `Table`(`ui/table.tsx`)의 셀은 기본 `whitespace-nowrap`, 컨테이너는 `overflow-x-auto`다 | 코드 확인 | 375px에서 이름 셀만 `whitespace-normal`로 덮어써야 가로 스크롤이 생기지 않는다 |
| N13 | 제목 `h2`는 `BenchmarkCharts`가 아니라 `src/routes/_authenticated/index.tsx` 23행에 있다(`mb-4`) | 코드 확인 | 부제를 제목에 붙이려면 이 파일 한 줄을 고쳐야 한다(8절, 결정 f) |
| N14 | 계열 이름은 `series[0]?.name`이다. `useMonthlySeries`는 `portfolio.map`이라 입력 프리셋과 **인덱스가 정렬**돼 반환된다(데이터가 아예 없으면 `[]`) | `useMonthlySeries.ts` 188행, 156~159행 | 이름·스타일은 `PORTFOLIO_PRESETS[i]`에서 가져오면 빈 시리즈에서도 이름이 `undefined`가 되지 않는다 |

## 3. 결정 지점 (안과 추천 — 결정은 사용자 몫)

### (a) 기본 표시 계열 (확인 사항 6)

| 안 | 기본으로 보이는 선 | 장점 | 단점 |
|---|---|---|---|
| A | 8개 전부 | 숨은 정보 없음, 구현이 가장 단순(`defaultVisible` 전부 true) | 색약 기준 구분 불가 쌍 존재(6절: 최소 색차 9.3), 모바일 범례 4줄 |
| **B (추천)** | VTI, QQQ + 3펀드, 100% 주식형, 은퇴자 안전형(5개). 게으른, 채권 중심형, 성장 중심형은 범례를 눌러 켠다 | 기본 5개는 색약 포함 최소 색차 23.7(계산값). 위험 스펙트럼(안전·균형·공격)이 한 화면에 있다 | 숨은 선 3개를 사용자가 알아야 함 → 범례 안내 문구 필요(11절). 이 3개의 데이터가 "없다"와 "숨겼다"가 헷갈릴 수 있음 → 알림 줄로 구분 |
| C | VTI, QQQ + 3펀드 1개 | 가장 깔끔 | 비교 대상이 너무 적어 "추천 포트폴리오 비교"의 의미가 약해진다 |

- 추천 B의 근거: 색 6개를 색약까지 안전하게 구분할 수 없다는 계산 결과(6절)가 있고, `series[].hidden`으로 이벤트 없이 구현된다(N5). 안 A로 바꿀 때는 계열 표(5절)의 `기본 표시` 열을 전부 `예`로 바꾸는 것만으로 된다(다른 명세 불변).
- 어느 안이든 표 보기(10절)와 접근성 요약은 **8개 전부**를 담는다(표는 범례 토글과 무관).

### (b) 부제 가정 문구 (확인 사항 7, 12번)

| 안 | 문구 | 조건 |
|---|---|---|
| **b1 (추천)** | `포트폴리오는 매월 목표 비중으로 리밸런싱하고 수수료·세금은 반영하지 않습니다.` | **현재 계산에 맞춘 문구.** 계산 변경 없음. 코드 확인: 모든 프리셋이 `RebalanceFrequency.MONTHLY`로 계산됨(`checkRebalanceCondition`의 MONTHLY는 매월 true) |
| b2 | `포트폴리오는 각자의 리밸런싱 주기(분기·반기·월)에 따라 비중을 맞추고 …` | 계산을 프리셋별 주기로 바꾸는 전제. `useMonthlySeries`가 포트폴리오별 주기를 쓰도록 바뀌어야 한다(범위 밖). 바뀌면 선 모양이 달라진다(분기·반기는 월간보다 덜 자주 비중을 맞춘다) |

- 추천 b1의 이유: 화면은 지금 계산 그대로를 말해야 한다. Home에는 프리셋 주기 표기가 없어(N9) 모순 노출이 없다. b2는 계산이 바뀐 뒤 문구만 교체한다(11절 문구 표에 대체 문구 병기).
- "수수료·세금 미반영"은 `useMonthlySeries`·`calculateCumulative`에 수수료·세금 항목이 없는 것을 읽고 쓴 것이다(코드 확인). `rebalancePortfolioForChart`는 수량을 소수로 계산한다(코드 확인). 

### (c) 벤치마크 무채색 (차이 A)

| 안 | VTI 색 | 장점 | 단점 |
|---|---|---|---|
| c1 | `twColor('gray-500')` 하나만 (VTI·QQQ 둘 다 회색, 점선 모양만 다름) | 파일 변경 최소 | 두 벤치마크를 색으로 구분 못 함. 선 모양(점선 6 vs 점선 2)에만 의존 |
| **c2 (추천)** | `getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim()` (VTI), `twColor('gray-500')` (QQQ) | 토큰과 연동(research「스타일 시스템」: 가능하면 `getComputedStyle`). `resource.ts`에 `foreground` 값을 복제하지 않는다 | SSR에서 `document`가 없어 가드와 대체색이 필요(아래). 렌더 시점에 읽는다 |
| c3 | `twColor`에 `foreground: '#191c1f'` 추가 | SSR 안전, 단순 | `--foreground` 값(`#191c1f`)을 복제해 토큰과 어긋날 수 있다 |

- c2 규칙: 헬퍼 `readCssColor(name, fallback)`(model 파일). `typeof document === 'undefined'`이거나 값이 빈 문자열이면 `fallback`을 쓴다. VTI의 fallback은 `twColor('gray-500')`. 값에는 `.trim()`을 한다(커스텀 속성은 앞 공백이 남을 수 있음, 가설). 0% 기준선도 같은 헬퍼로 `--muted-foreground`를 읽는다(fallback `twColor('gray-500')`).
- c2의 약점: fallback이 쓰이면 VTI·QQQ가 같은 회색이 된다. 점선 모양(6 vs 2)이 둘을 계속 구분하므로 허용한다.

### (d) 표 보기에 최대 낙폭 포함 (home.md "데이터 가능 시")

- 데이터: 월별 누적 수익률 시리즈가 메모리에 있어 **월말 기준 최대 낙폭**은 계산할 수 있다(`1+r/100` 지수의 고점 대비 최저점). 새 API는 필요 없다.
- 추천: **이번에는 제외**. 이유: (1) 다른 화면의 최대 낙폭과 정의(일별/월별)가 다를 수 있어 같은 서비스에서 두 값이 다르게 보일 수 있다(다른 화면 정의 미확인, 추정). (2) 계산 로직이 새로 생긴다 — 범위의 "데이터·로직 제외"에 가깝다. (3) 모바일 3열 제약.
- 포함하기로 하면: 10절에 변형 규칙과 예시(12절 T6)를 적어 두었다.

### (e) 툴팁·표의 값 글자색

| 안 | 내용 |
|---|---|
| **e1 (추천)** | 값은 `text-foreground`(중립) + 부호로 방향 전달. 시리즈 색은 **선 모양 견본과 선 자체**에만 쓴다 |
| e2 | 값을 `text-green-700`/`text-red-700`로 방향 색 표기 |

- 추천 e1의 이유: 시리즈 색을 글자에 쓰면 노랑·주황·하늘색이 흰 배경 4.5:1을 못 넘는다(차이 C. 예: `orange-600` 3.56, `sky-600` 4.10, 계산값). e2는 8줄에 초록·빨강이 섞여 선 색(주황·분홍 계열)과 혼동을 낳는다(주황·분홍 계열과 `red-700`의 색차가 27~38로 가깝다, 계산값). 색 없이 부호로 방향을 전하므로 "색만으로 의미 전달 금지"를 만족한다.

### (f) 제목·부제 위치

- 추천: **`index.tsx` 23행의 `mb-4` → `mb-1` 한 줄만 고치고**, 부제는 `BenchmarkCharts`가 첫 자식으로 그린다. 제목 텍스트는 그대로 "벤치마크 비교".
- 대안: `BenchmarkCharts`가 `-mt-3`로 끌어올림(취약, 비추천), 또는 제목을 컴포넌트 안으로 옮김(`index.tsx` 구조 변경 폭이 더 큼).
- 주의: `index.tsx`는 H-4 작업 묶음(D)도 건드린다. 이번 변경은 클래스 한 줄이라 병합 충돌 위험이 작지만 같은 파일이다(15절).

### (g) 곡선 보간

- 추천: `stroke.curve: 'straight'`. `smooth`는 월별 점 사이를 곡선으로 이어 점에 없는 봉우리를 그릴 수 있다(보간 곡선의 일반 성질, 이 차트의 값으로 미측정). 월별 36점이면 직선도 충분히 읽힌다. 기본값은 `lineChart.tsx`에 남기고 Home에서만 덮어쓴다.

### (h) 시간대

- 추천: x 라벨과 툴팁 월을 **UTC 기준**으로 만든다(`datetimeUTC: true`, 월 문자열은 `toISOString().slice(0,7)`). KST에서 결과는 현재와 같고, UTC- 시간대의 월 어긋남(N7)을 막는다.

## 4. 문제 목록

| ID | 문제 | 위치 | 사용자 영향 | 우선순위 | 난이도 |
|---|---|---|---|---|---|
| P1 | 8개 선이 모두 실선·유사색, 빨강·초록 사용(의미색 충돌), 벤치마크·포트폴리오 구분 없음 | `benchmarkCharts.tsx` `colors`(122~134행), `stroke` | 어떤 선이 무엇인지 범례와 눈을 오가며 대조. 오르는 빨간 선이 하락처럼 읽힘. 색약은 구분 불가 | 높음 | 컴포넌트 구조 변경(옵션 + 계열 메타) + `resource.ts` |
| P2 | 툴팁이 인덱스로 값을 읽음(N3), 부호 없음, 정렬 없음, 벤치마크 표시 없음, 값 글자를 시리즈 색으로 칠함(대비), `rounded-xl` | `custom`(163~203행) | 서로 다른 달의 값을 같은 달로 오인. 누가 1등인지 8줄을 훑어야 함. 노랑·주황 글자는 읽기 어려움 | 높음 | 컴포넌트 구조 변경 |
| P3 | 기간·가정·기준 시점(계열마다 첫 달=0%, 시작 달 상이) 설명 없음. 축 제목 "기간"은 정보 없음. 월 라벨 `yy-MM`이 모호 | `index.tsx` 23행, `xaxis`/`yaxis` title | "최근 3년"이라 믿고 끝 값을 비교하지만 벤치마크는 더 짧을 수 있음(차이 E) | 높음 | 컴포넌트 구조 변경 |
| P4 | 오류 `<p>error</p>`, 로딩 스피너 `p-12` → 지연 로딩 폴백 `h-64` → 차트 순으로 높이가 튐, 빈·부분 데이터 표시 없음, 시리즈 이름 `undefined`(차이 D) | `benchmarkCharts.tsx` 101~111행, 85~96행 | 실패 시 원인·다음 행동 없음. 포트폴리오 선이 뒤늦게 나타나는 것을 이유를 모르고 봄 | 높음 | 컴포넌트 구조 변경 |
| P5 | 툴바 5개 아이콘·드래그 줌 상시 노출(줌하면 복귀 방법 없음 위험), 0% 기준선 없음, y축 `100.00%` 소수 둘, 범례 위치·글자 크기·벤치마크 표시 없음 | `toolbar`, `yaxis`, `legend` | 정보 대비 시각 잡음. 0 위·아래 구분이 눈금뿐 | 중간 | 스타일만 변경(옵션) |
| P6 | 옵션 객체·함수가 렌더마다 새로 생겨 `updateOptions`가 반복될 수 있음(N2) | `benchmarkCharts.tsx` 113~217행 | 범례 토글이 풀리거나 불필요한 재그림(가설) | 중간 | 컴포넌트 구조 변경 |
| P7 | `chart.height: 400` 죽은 값 + `h-80` + 폴백 `h-64` (N1, N8) | 옵션, `containerClass` | 로딩↔완료 전환 시 레이아웃 튐(추정) | 중간 | 스타일만 변경 |
| P8 | 대체 텍스트·표 없음 / `role="img"` 계획은 Apex 접근성과 충돌(N4) | 래퍼 | 스크린리더·키보드 사용자는 값을 알 수 없음 | 중간 | 컴포넌트 구조 변경(표 보기 신규) |
| P9 | `smooth` 보간, `datetimeUTC: false`(N7) | `stroke`, `xaxis.labels` | 없는 봉우리·월 어긋남(UTC-) | 낮음 | 스타일만 변경 |

우선순위 높음은 4개다.

## 5. 계열 명세

### 5.1 계열 표 (순서 = 배열 순서 = 범례 순서)

계열 순서는 고정이다: 벤치마크 2개 → `PORTFOLIO_PRESETS` 배열 순서. 빈 시리즈를 빼도 순서는 유지된다.

| 순서 | 키 | 표시 이름 | 종류 | 색 키 → hex | 선 모양 `dashArray` | 굵기 | 기본 표시 | 툴팁 견본 |
|---|---|---|---|---|---|---|---|---|
| 1 | `VTI` | VTI | 벤치마크 | `--foreground` (`#191c1f`, c2) | `6` (긴 점선) | 2 | 예 | `border-dashed` |
| 2 | `QQQ` | QQQ | 벤치마크 | `gray-500` → `#6b7280` | `2` (점) | 2 | 예 | `border-dotted` |
| 3 | `three-fund` | 3펀드 포트폴리오 | 포트폴리오 | `sky-600` → `#0284c7` * | `0` | 2 | 예 | `border-solid` |
| 4 | `all-equity` | 100% 주식형 | 포트폴리오 | `orange-600` → `#ea580c` * | `0` | 2 | 예 | `border-solid` |
| 5 | `lazy-portfolio` | 게으른 포트폴리오 | 포트폴리오 | `cyan-700` → `#0e7490` * | `0` | 2 | 아니오(숨김) | `border-solid` |
| 6 | `retirement-safe` | 은퇴자 안전형 | 포트폴리오 | `purple-700` → `#6d28d9` * | `0` | 2 | 예 | `border-solid` |
| 7 | `bond-focused` | 채권 중심형 | 포트폴리오 | `amber-700` → `#b45309` * | `0` | 2 | 아니오(숨김) | `border-solid` |
| 8 | `growth-focused` | 성장 중심형 | 포트폴리오 | `pink-700` → `#be185d` * | `0` | 2 | 아니오(숨김) | `border-solid` |

- `*` = `twColor`에 없는 키. 6절 "resource.ts 변경"으로 추가한다.
- 안 A(8개 전부 표시)를 고르면 `기본 표시` 열을 전부 "예"로 바꾼다. 다른 열은 그대로다.
- 굵기를 모두 2로 둔 것은 home.md H-3 개선안의 "굵기 변화 불필요"를 따른 것이다. 점선·실선 차이로 충분하다고 본다(추정).
- 벤치마크 점선이 포트폴리오 실선보다 먼저 그려져(아래에 깔려) 실선에 가릴 수 있다. 계열 순서를 바꾸면 범례 순서도 바뀌므로 이 순서를 유지하고, 가림은 허용한다(가설: 점선이 완전히 가려지는 일은 드묾).

### 5.2 이름으로 색을 매핑하는 규칙 (차이 D)

1. 스타일 표(5.1)는 **키 → 스타일**의 객체로 만든다. 키는 벤치마크는 티커(`BENCHMARK_TICKERS`의 문자열), 포트폴리오는 `PORTFOLIO_PRESETS[i].id`다. 이름 문자열(`series[0]?.name`)도, 시리즈 인덱스(`index % colors.length`)도 색을 정하는 데 쓰지 않는다.
2. 계열을 만들 때 `{ key, name, kind, color, dashArray, width, hidden, data }`를 하나씩 만든다. Apex에 넘기는 `series`(`name`, `data`, `hidden`)와 `colors`·`stroke.width`·`stroke.dashArray` 배열은 **같은 배열을 `map`해서** 만든다. 배열 길이·순서가 어긋날 수 없다.
3. 포트폴리오 이름은 `monthlySeries[i]`의 `i`로 `PORTFOLIO_PRESETS[i]`를 찾아 `name`과 `id`를 쓴다(N14: 입력 프리셋과 인덱스 정렬). `series[0]?.name`은 더 쓰지 않는다. 이 정렬이 깨질 수 있는 유일한 경우는 `monthlySeries.length !== PORTFOLIO_PRESETS.length`이며, 그때는 포트폴리오 전체를 "준비 안 됨"으로 본다(9절 상태 3).
3-1. `monthlySeries[i].length === 0`(공통 월 없음)이면 그 포트폴리오를 **차트 시리즈에서 빼고**(빈 `data`를 Apex에 넘기지 않는다) "표시할 데이터가 없는 계열" 목록(11절 N1)에 이름을 넣는다. 다른 계열의 색은 키 기준이라 밀리지 않는다.
4. 스타일 표에 없는 키(프리셋이 추가된 경우)는 대체 스타일 `{ color: twColor('gray-500'), dashArray: 0, width: 2, hidden: true }`을 쓴다. 단위 테스트가 `PORTFOLIO_PRESETS` 모든 `id`가 표에 있음을 보증한다(B1).
5. 벤치마크 계열은 `BENCHMARK_TICKERS` 순서이고, 해당 티커 데이터가 없으면(`tickerData.length === 0`, `baseVal` 무효) 만들지 않는다. 지금은 `return null`/`return`으로 빠지는 기존 동작을 유지하고, 빠진 티커는 N1 목록에 넣는다.
6. 계산식(벤치마크 `(close - baseVal) / baseVal * 100`, 포트폴리오 `cumulativeReturnsPercent`)은 **바꾸지 않는다**.

## 6. 색 대비·구분 (계산값)

계산: WCAG 2.x 상대 휘도. 배경 `bg-card` `#ffffff`. 스크래치 스크립트로 계산했다(저장소 밖). 선·견본은 비텍스트 대비 3:1(WCAG 1.4.11) 기준을 쓴다. **시리즈 색은 글자에 쓰지 않는다**(e1).

### 6.1 흰 배경 대비

| 계열 | 색 | 대비 | 3:1 |
|---|---|---|---|
| VTI | `#191c1f` | 17.11 | 통과 |
| QQQ | `#6b7280` | 4.83 | 통과 |
| 3펀드 | `#0284c7` | 4.10 | 통과 |
| 100% 주식형 | `#ea580c` | 3.56 | 통과(여유 0.56) |
| 게으른 | `#0e7490` | 5.36 | 통과 |
| 은퇴자 안전형 | `#6d28d9` | 7.10 | 통과 |
| 채권 중심형 | `#b45309` | 5.02 | 통과 |
| 성장 중심형 | `#be185d` | 6.04 | 통과 |
| (참고) grid `#e2e2e7` | | 1.29 | 격자는 장식, 선보다 훨씬 옅다 |
| (참고) 0% 기준선 `--muted-foreground` `#505a63` | | 7.04 (H-2 문서 계산값) | 통과 |
| (참고) 기존 `orange-500` / `teal-500` / `yellow-500` | | 2.80 / 2.49 / 1.92 | **미달** → 쓰지 않음 |
| (참고) 기존 `pink-500` / `purple-500` / `blue-600` | | 3.53 / 4.23 / 5.17 | 통과하나 아래 구분 기준으로 교체 |

### 6.2 구분 근거: 색약 시뮬레이션 색차

방법: 각 색을 Machado 2009(심도 1.0) 행렬로 적-녹(protan)·녹-적(deutan)·청-황(tritan) 시뮬레이션한 뒤 CIE76 색차(ΔE)를 쟀다. ΔE가 클수록 구분된다. "ΔE 10 안팎 이상이면 나란히 놓았을 때 구분된다"는 것은 일반 경험칙으로 쓴 것이며 **얇은 선에서는 더 큰 값이 필요하다(추정, 미검증)**.

| 비교 집합 | 정상 | protan | deutan | tritan | 가장 약한 쌍 |
|---|---|---|---|---|---|
| 기본 5개(VTI, QQQ, sky-600, orange-600, purple-700) | 모두 ≥ 35 | ≥ 32 | ≥ 34 | **23.7** | tritan: `gray-500`/`purple-700` |
| 8개 전부 | 22.7 | 9.3 | 15 | 10 | protan: `orange-600`/`amber-700` 9.3 |
| (참고) 기존 팔레트 6색(`blue-600, orange-500, purple-500, teal-500, pink-500, indigo-500`) | 9.3 | 3.0 | 3.4 | 1.7 | `blue-600`/`indigo-500` |

8개 중 약한 쌍(ΔE, 정상/protan/deutan/tritan): `orange-600`-`amber-700` 23/9/15/25, `sky-600`-`cyan-700` 24/22/22/10, `orange-600`-`pink-700` 62/66/55/15, `amber-700`-`pink-700` 57/59/43/16, `cyan-700`-`pink-700` 86/17/38/105 (계산값).

- **같은 후보군(Tailwind의 blue·sky·indigo, cyan·teal, orange·amber, pink·fuchsia, purple 계열 중 흰 배경 3:1 이상)에서 계열 하나씩 6개를 골라 전수 비교했을 때 최소 색차의 최댓값이 9.3**이었다(계산값). 6개 이상을 색만으로 구분하는 팔레트는 이 후보군에서 만들 수 없다. 이것이 (a)의 추천 근거이며, 선 모양(벤치마크 점선) + 기본 표시 5개로 푼다.
- 숨김 3개(게으른·채권 중심형·성장 중심형)는 사용자가 의도해 켠다. 켜고 나서 `orange-600`/`amber-700`(protan)처럼 약한 쌍이 함께 보이면 툴팁 이름과 범례 호버 강조로 보완한다.
- 후보에서 `teal`을 뺀 이유: `teal-500` 대비 2.49(미달), `teal-700`은 초록과 가까운 청록이라 규칙("red/green 계열 배제")과 충돌할 여지가 있다.
- `orange-600`·`amber-700`·`pink-700`과 `red-700`(#b91c1c)의 정상 시야 색차는 28.0·27.1·37.5로, 나머지 색(≥ 78)보다 가깝다(계산값). 이 차트는 방향을 색으로 전하지 않으므로(e1) 의미 충돌은 없다고 본다. 주황·분홍을 "하락"으로 읽을 가능성은 남는다(추정).
- `twColor` 값은 Tailwind v3 팔레트 hex다(기존 항목도 같은 체계: `blue-600 #2563eb`). Tailwind v4의 기본 팔레트는 oklch라 `sky-600`을 CSS로 쓰면 값이 조금 다를 수 있으나, 차트 옵션은 `twColor` hex만 쓰므로 영향 없다.

### 6.3 resource.ts 변경 (새 디자인 토큰이 아니라 기존 매핑 확장)

`twColor`의 `colors` 객체에 **추가만** 한다. 기존 10개 키·값은 변경 금지.

| 추가 키 | hex | 근거 |
|---|---|---|
| `sky-600` | `#0284c7` | 3펀드. 대비 4.10, 기본 5개 중 tritan 최소 색차 23.7을 만드는 청색 |
| `orange-600` | `#ea580c` | 100% 주식형. 기존 `orange-500`(대비 2.80)은 3:1 미달 |
| `purple-700` | `#6d28d9` | 은퇴자 안전형. 대비 7.10. `sky-600`과 함께 쓸 때 deutan 색차 34.6(계산값). `blue-600`+`purple-700` 조합은 deutan 6.5로 가까워 `blue-600` 대신 `sky-600`을 골랐다 |
| `cyan-700` | `#0e7490` | 게으른(숨김). 대비 5.36 |
| `amber-700` | `#b45309` | 채권 중심형(숨김). 대비 5.02 |
| `pink-700` | `#be185d` | 성장 중심형(숨김). 대비 6.04 |

- `twColor`의 `#000000` 기본값 동작과 반환 타입은 바꾸지 않는다. 대신 테스트가 위 키가 모두 `#000000`이 아님을 확인한다(N11, B1).
- 기존 키(`red-500`, `green-500` 등)는 이 화면에서 더 쓰지 않지만 다른 사용처 여부를 확인하지 않았으므로 지우지 않는다.

## 7. 옵션 명세 (Home 옵션에서만 덮어쓴다)

`lineChart.tsx`는 한 줄도 바꾸지 않는다. `deepMerge`는 **배열은 통째로 교체**하고 객체는 병합한다(코드 확인). 아래 값은 `BenchmarkCharts`가 넘기는 `options`다.

| 옵션 키 | 값 | 이유 / 확인 |
|---|---|---|
| `chart.height` | **삭제** | N1: prop `height="100%"`가 이긴다. 높이는 래퍼에서만(8절) |
| `chart.toolbar.show` | `false` | 36점 월별 차트에서 줌·패닝 가치가 낮고 터치 오조작 위험(home.md H-3-4) |
| `chart.zoom.enabled` | `false` | 툴바를 숨겨도 드래그 줌이 켜져 있으면 복귀 버튼이 없어 갇힌다(가설: Apex가 툴바 없이도 선택 줌을 허용). 둘 다 끈다 |
| `chart.accessibility.description` | 11절 `aria` 템플릿으로 만든 문장 | N4. `<title>`·`<desc>`로도 들어가 브라우저가 네이티브 툴팁을 띄우는지는 (가설). 뜨면 12절 B16 대체안 |
| `series[]` | `{ name, data, hidden }` (5.2) | 기본 표시(a). `hidden`은 `true`인 것만 키를 둔다 |
| `colors` | `계열.map(color)` | 5.1, 5.2 |
| `stroke.width` | `계열.map(width)` = 전부 `2` | |
| `stroke.dashArray` | `계열.map(dashArray)` = `[6, 2, 0, 0, 0, 0, 0, 0]`(숨김 포함 8개 모두일 때). **계열별 숫자**(N6) | home.md의 `[6,4]` 정정 |
| `stroke.curve` | `'straight'` | (g) |
| `dataLabels.enabled` | `false` | 현행 유지 |
| `xaxis.type` | `'datetime'` | 현행 |
| `xaxis.title` | **삭제**("기간") | 정보 없음, 세로 약 20px 확보. 기간은 부제로 |
| `xaxis.labels.datetimeUTC` | `true` | (h), N7 |
| `xaxis.labels.format` | `'yyyy-MM'` | `yy-MM`은 "25-01"이 1월 25일처럼 읽힘. 툴팁 월과 같은 형식. 좁은 폭에서 겹침은 Apex 기본 `hideOverlappingLabels`에 맡김(가설) |
| `yaxis.title` | **삭제**("누적 수익률 (%)") | 눈금에 `%`가 있고 부제가 "누적 수익률"을 말한다. 모바일 가로 폭 절약 |
| `yaxis.forceNiceScale` | `true` | 눈금이 정수로 떨어지게(가설: 짧은 범위에서는 소수 눈금이 나옴 → 포매터가 처리) |
| `yaxis.labels.formatter` | 모듈 상수 함수 `formatAxisPercent` (13절 규칙) | 정수면 `+50%`/`0%`/`-10%`, 아니면 소수 1자리 |
| `annotations.yaxis` | `[{ y: 0, borderColor: <--muted-foreground, c2>, borderWidth: 1, strokeDashArray: 0, opacity: 1 }]` | 0% 실선(1px). 격자(`#e2e2e7`, 대비 1.29)보다 분명히 짙다. QQQ 점(2px, `gray-500`)과 같은 회색 계열이지만 굵기·실선/점이 다르다 |
| `legend.show` | `true` | |
| `legend.position` / `horizontalAlign` | `'top'` / `'left'` | home.md H-3-3 |
| `legend.fontSize` | `'13px'` | |
| `legend.itemMargin` | `{ horizontal: 12, vertical: 4 }` | 줄바꿈 시 터치 높이 확보(추정) |
| `legend.formatter` | 모듈 상수 `legendFormatter(name)` → 벤치마크면 `${name} (벤치마크)`, 아니면 `name` | 범례 마커는 점선을 표시하지 못한다(가설) → 텍스트로 구분 |
| `legend.onItemClick.toggleDataSeries` | `true` | 기본값이지만 명시 |
| `legend.onItemHover.highlightDataSeries` | `true` | 기본값이지만 명시 |
| `responsive` | `[{ breakpoint: 640, options: { legend: { fontSize: '12px', itemMargin: { horizontal: 8, vertical: 4 } } } }]` | 모바일 범례. Apex `responsive`는 창 너비 기준(가설) |
| `tooltip.enabled` / `shared` / `intersect` | `true` / `true` / `false` | 기본값이지만 `custom`이 같은 월 전체를 그리는 전제라 명시 |
| `tooltip.x.format` | **삭제** | `custom`이 날짜를 직접 그리므로 중복 |
| `tooltip.custom` | `({seriesIndex, dataPointIndex, w}) => string` (8절) | |
| `grid` | 현행 유지(`borderColor: '#e2e2e7'`, `row.colors` 투명) | 확정 규칙 |

옵션 안정성(P6, N2):

- 옵션 객체는 `useMemo`로 만든다. 의존성은 `chartSeries`(그리고 계열 메타)뿐이다. `formatter`·`legendFormatter`는 **모듈 최상위 함수**, `custom`은 `chartSeries`를 닫아 쓰는 함수이므로 `useMemo` 안에서 만든다. 부모가 리렌더해도 같은 참조여야 한다.
- 이렇게 하면 `y()` 깊은 비교가 같다고 판단해 `updateOptions`를 부르지 않는다(N2, 코드 확인). 사용자가 토글한 범례 상태가 리렌더로 풀리지 않는다(가설).
- `readCssColor`는 `useMemo` 안(렌더 중)에서 한 번 읽는다. SSR에서는 fallback.

## 8. 툴팁 명세

### 8.1 값 찾는 규칙 (N3)

1. 호버한 월의 x는 `w.globals.seriesX[seriesIndex][dataPointIndex]`(현행 코드가 쓰는 경로)다. Apex 5 내부 경로 `w.seriesData.seriesX`와 같은 값(가설).
2. 각 계열의 값은 **그 x와 같은 타임스탬프를 가진 점**을 `chartSeries`(우리 배열, `data: {x, y}[]`)에서 찾아 쓴다. `series[idx][dataPointIndex]`는 쓰지 않는다. 계열을 만들 때 `Map<number, number>`를 같이 만들어 두면 된다.
3. `w.globals.collapsedSeriesIndices`에 든 계열(범례로 숨겼거나 처음부터 숨김)은 행에서 뺀다. 처음 숨긴 계열이 이 배열에 들어 있는지는 (가설) — 브라우저에서 확인하고, 아니면 `hidden` 메타를 함께 본다.
4. 해당 월에 점이 없는 계열(예: 벤치마크가 아직 시작 전)은 **행을 유지하고 값을 `-`**(`formatSignedPercent(undefined)`와 같은 문자)로 둔다. 맨 아래에 둔다. 계열이 사라지면 "VTI는 어디 갔지?"가 생긴다.
5. 정렬: 값이 있는 행은 **값 내림차순**(원값 기준, 같으면 계열 순서). 값 없는 행은 마지막.

### 8.2 HTML 구조와 클래스

`tooltip.custom`은 문자열을 반환한다. 이름은 `escapeHtml`을 거친다(상수지만 방어). 클래스는 문자열 안에 있어도 Tailwind가 소스에서 찾아 생성한다(추정: v4 소스 스캔).

```
<div class="font-sans min-w-48 max-w-72 rounded-lg border border-border bg-card p-3 text-sm text-foreground">
  <div class="font-semibold">{YYYY-MM}</div>
  <div class="mb-2 text-xs text-muted-foreground">누적 수익률 · 각 선의 첫 달 대비</div>
  <ul class="flex flex-col gap-1">
    <li class="flex items-center justify-between gap-4">
      <span class="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" class="w-4 shrink-0 border-t-2 {border-solid|border-dashed|border-dotted}" style="border-color:{hex}"></span>
        <span class="break-words">{이름}</span>
        <!-- 벤치마크만 -->
        <span class="shrink-0 text-xs text-muted-foreground">(벤치마크)</span>
      </span>
      <span class="shrink-0 text-right font-semibold tabular-nums">{+12.34%}</span>
    </li>
    ...
  </ul>
</div>
```

| 항목 | 규칙 |
|---|---|
| 모서리 | `rounded-lg`(차이 C의 `rounded-xl` 정정). `border border-border bg-card`, **그림자 없음** |
| 글꼴 | `font-sans`(`--font-sans` = Pretendard, `styles.css`). 인라인 `font-family`·`font-size`는 쓰지 않는다 |
| 값 글자색 | **`text-foreground`**(상속). 시리즈 색을 글자에 쓰지 않는다(e1, 6절). 내부 `style` 속성은 견본의 `border-color` 하나뿐이다(문자열 HTML이라 `design-check` 비대상) |
| 견본 | 점(`size-2 rounded-full`) 대신 **선 모양 견본**(`w-4 border-t-2`): 벤치마크 VTI `border-dashed`, QQQ `border-dotted`, 포트폴리오 `border-solid`. 색약 사용자가 모양으로 구분한다. 점선 간격이 차트 선과 정확히 같지는 않다(브라우저 border 렌더, 추정) |
| 정렬 | 이름 왼쪽, 값 오른쪽 끝(`justify-between`), 값 `tabular-nums` + `text-right`. 이름이 길면 줄바꿈(`break-words`), 값은 줄이지 않는다(`shrink-0`) |
| 접미 | 벤치마크 행에만 이름 뒤 `(벤치마크)` (`text-xs text-muted-foreground`). 범례·표·접근성 문장과 같은 문구 |
| 폭 | `min-w-48`(192px) ~ `max-w-72`(288px). 375px에서 넘치지 않는다 |
| 날짜 | `{YYYY-MM}` — 호버 x의 UTC 월(`toISOString().slice(0,7)`). 축 라벨 `yyyy-MM`과 같다 |
| 값 표기 | `formatSignedPercent(value)` 그대로(소수 2자리, `+`/`-`, 반올림 0은 `0.00%`). 하이픈-마이너스 `-`. 값 없음은 `-` |
| Apex 바깥 상자 | `.apexcharts-tooltip`이 자체 배경·테두리·그림자를 가져 안쪽 카드와 이중 테두리가 된다(가설, 브라우저 미확인). `containerClass`에 `[&_.apexcharts-tooltip]:bg-transparent! [&_.apexcharts-tooltip]:border-0! [&_.apexcharts-tooltip]:shadow-none!`을 넣어 지운다. Apex CSS는 레이어 밖이라 `!`가 필요하다(추정). 안 먹으면 구현자가 임의로 `styles.css`를 고치지 말고 사용자에게 올린다 |

## 9. 상태별 표

높이: 아래 모든 상태에서 차트 영역(스켈레톤·오류·빈·차트)은 **같은 래퍼 높이** `h-96 md:h-[28rem]`(모바일 384px / md(768px) 이상 448px)를 갖는다. 부제 2줄은 모든 상태에서 같은 줄 수를 유지한다(상태에 따라 부제 문구가 바뀌는 것은 첫 줄의 기간 부분뿐).

| # | 상태 | 조건 | 보이는 화면 | 문구 | 높이 |
|---|---|---|---|---|---|
| 1 | 로딩 | `benchmarkLoading` | 부제 2줄(기간 자리 = `최근 3년`) + 스켈레톤 `div.h-full.w-full.rounded-lg.bg-muted.animate-pulse`에 `role="status"`, 안에 `span.sr-only` | sr-only: `벤치마크 비교 차트를 불러오는 중입니다` | 래퍼 |
| 2 | 벤치마크 오류 | `benchmarkError` | `role="alert"` 카드: `flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center`. 제목 `text-lg font-semibold text-foreground`, 본문 `text-sm text-muted-foreground`, `Button size="sm" variant="outline"` | 제목 `차트 데이터를 불러올 수 없습니다` / 본문 `잠시 후 다시 시도해 주세요.` / 버튼 `다시 시도`(`refetch()`) | 래퍼 |
| 3 | 포트폴리오 데이터 없음·지연 | 벤치마크 OK, `monthlySeries.length === 0` (또는 `!== PORTFOLIO_PRESETS.length`) | 벤치마크 2개 선만 있는 차트 + 알림 N2. 로딩 중인지 실패인지 구분하지 못한다(`useMonthlySeries`가 둘 다 `[]`, 코드 확인) | N2: `추천 포트폴리오 데이터를 불러오는 중이거나 불러오지 못했습니다. 지금은 벤치마크만 표시합니다.` | 래퍼 |
| 4 | 일부 시리즈 빈 데이터 | `monthlySeries[i].length === 0`인 `i`가 있거나 벤치마크 티커 일부 누락 | 해당 계열만 빠진 차트(범례·툴팁·색 매핑 모두 키 기준이라 다른 선 색 불변) + 알림 N1. 표에는 `데이터 없음` 행 | N1: `표시할 데이터가 없는 계열: {이름, 이름}` | 래퍼 |
| 5 | 전체 빈 데이터 | 계열이 0개(벤치마크 없음 + 포트폴리오 없음/지연) | 차트 대신 빈 카드: 오류 카드와 같은 구조, 테두리는 `border-border`(오류 아님), 버튼 없음 | 제목 `표시할 데이터가 없습니다` / 본문 `벤치마크와 추천 포트폴리오 데이터를 찾지 못했습니다.` | 래퍼 |
| 6 | 벤치마크 전부 없음 + 포트폴리오 있음 | `benchmarks`가 비었거나 두 티커 모두 누락 | 포트폴리오 선만 있는 차트 + N1(`VTI, QQQ`) | N1 | 래퍼 |
| 7 | 시작 달이 계열마다 다름 | 시리즈 첫 달이 서로 다름 (차이 E) | 정상 차트 + 알림 N3 | N3(11절) | 래퍼 |

- 상태 3·5의 한계: 벤치마크가 비어 있고 포트폴리오가 아직 로딩 중이면 짧게 "표시할 데이터가 없습니다"가 보였다가 차트로 바뀐다. `useMonthlySeries`가 로딩 상태를 내보내지 않기 때문이다(`useMonthlySeries.ts`는 범위 밖). 실데이터에서 벤치마크가 비는 일은 드물다(추정).
- 상태 2: `retry: 3`이라 오류 화면이 뜨기까지 스켈레톤이 몇 초 간다(react-query 기본 재시도 간격 기준 약 7초, 추정). 진행률을 알 방법이 없어 스켈레톤 + sr-only 문구만 둔다.
- 오류 원문(`error.message`)은 노출하지 않는다. 제목을 `text-destructive`로 칠하지 않는다(대비 4.24, 4.5:1 미달 — H-2 문서 계산값). 테두리만 `border-destructive/20`로 오류임을 알린다.
- 알림(N1~N3)은 **차트 아래**에 둔다(10절 레이아웃). 로딩 후 알림이 생겨도 차트 위치가 밀리지 않는다.
- 게스트 안내(테스트 계정)는 이 컴포넌트 범위 밖이다(H-4).

## 10. 레이아웃·높이·375px

### 10.1 구조

```
index.tsx (카드 p-6)
├─ h2 "벤치마크 비교"  className: ... mb-1   (mb-4 → mb-1, 이 한 줄만)
└─ <BenchmarkCharts/>  div.flex.flex-col.gap-4
   ├─ 헤더 div.flex.flex-col.gap-1  : <p> 부제1, <p> 부제2   (text-sm text-muted-foreground)
   ├─ 차트 영역 div.h-96.md:h-[28rem]  ← 높이는 여기서만
   │    ├ 로딩 / 오류 / 빈  (상태 1·2·5, 모두 h-full)
   │    └ <LineChart containerClass="w-full h-full [&_.apexcharts-tooltip]:… "/>
   ├─ 알림 div.flex.flex-col.gap-1 : <p> N1/N2/N3 (text-sm text-muted-foreground)   (있을 때만)
   └─ <Collapsible className="flex flex-col gap-3">
        ├─ div.flex.flex-col.gap-2.sm:flex-row.sm:items-center.sm:justify-between
        │    ├ <p class="text-sm text-muted-foreground"> 범례 안내(차트 있을 때만)
        │    └ <CollapsibleTrigger asChild><Button variant="outline" size="sm"> 표로 보기 (ChevronDown size-3.5 aria-hidden)
        └─ <CollapsibleContent> 표 (11절)
```

- 높이 일원화: `chart.height` 삭제(N1), 래퍼 `h-96 md:h-[28rem]`가 유일한 지정이다. `LineChart`에는 `containerClass="w-full h-full ..."`를 준다. 이렇게 하면 Suspense 폴백(`h-64`)이 래퍼 안에 있어도 래퍼가 높이를 쥔다(N8).
- home.md의 `h-80 md:h-96`을 `h-96 md:h-[28rem]`로 키운 이유: 상단 범례가 8항목이면 모바일에서 3~4줄을 차지해 플롯이 줄어든다(추정, 범례 높이 약 22px × 4줄). 모바일을 키우는 쪽이 읽기에 유리하다.
- Collapsible 트리거: `Button variant="outline" size="sm"`(h-9, rounded-full). 라벨은 고정 `표로 보기`, 펼침 상태는 Radix가 `aria-expanded`로 알린다(가설: `asChild`와 함께 전달됨). 화살표는 `data-[state=open]:[&>svg]:rotate-180`로 돌린다(클래스만).
- 범례 안내 문구: 11절. 처음 숨긴 포트폴리오가 있는 경우(안 B)에만 `일부 포트폴리오는 처음에 숨겨져 있습니다` 부분을 포함한다.

### 10.2 375px 검증 기준 (이번에 포함 — M-2와 무관)

H-1로 사이드바는 상단 바 + 드로어로 바뀌었다. 차트 카드 폭 = 375 − 32(`PageContainer p-4`) − 48(카드 `p-6`) − 2(border) = **293px**(계산값. `index.tsx` 카드 `p-6`, `PageContainer` `p-4 md:p-6`).

| 기준 | 통과 조건 | 측정 방법 |
|---|---|---|
| 카드 가로 넘침 없음 | 카드(`index.tsx`의 `div.bg-card.rounded-xl`)의 `scrollWidth <= clientWidth` | DevTools 콘솔 |
| 차트 폭 | `.apexcharts-canvas` 폭이 래퍼 폭 ±2px | 콘솔 |
| 플롯 높이 | `.apexcharts-grid`(플롯 영역)의 높이 ≥ 200px | 콘솔 `getBoundingClientRect()` (추정: 래퍼 384 − 범례 ~88 − x축 ~30 − 여백 ~20 ≈ 246) |
| 범례 | 8항목이 카드 안에서 줄바꿈되고 잘리지 않음, 글자 12px | 스크린샷 |
| y축 라벨 | `+100%` 같은 라벨이 잘리지 않음 | 스크린샷 |
| x축 라벨 | 겹침 없음(Apex가 일부를 숨기는 것은 허용) | 스크린샷 |
| 툴팁 | 폭 ≤ 288px, 화면 밖으로 안 나감, 8행이 읽힘 | 차트를 탭해 확인(터치 에뮬레이션) |
| 표 보기 | 펼친 표에 가로 스크롤 없음(`.table-container`의 `scrollWidth <= clientWidth`), 3열 | 콘솔 |
| 부제·알림 | 줄바꿈되고 잘리지 않음 | 스크린샷 |
| 터치 대상 | 트리거 버튼 36px, 범례 항목 높이 ≥ 24px(WCAG 2.2 AA 최소 대상 크기 24px) | 콘솔 측정 (추정) |

- 페이지 전체의 가로 스크롤(`document.documentElement.scrollWidth`)은 **이 항목의 판정 대상이 아니다**. 시장 현황 캐러셀(M-2) 등 이 컴포넌트 밖 요인이 섞인다. 카드 단위로만 판정한다.
- 800px(데스크톱 검증 폭): 범례 1~2줄, 플롯 높이 ≥ 280px, 툴팁·표 정상.

## 11. 문구 확정안

| 위치 | 문구 / 템플릿 |
|---|---|
| 제목 (`index.tsx`, 변경 없음) | `벤치마크 비교` |
| 부제 1 (`<p>`) | `{기간} · 월별 누적 수익률 · 각 선의 첫 달을 0%로 둡니다` |
| `{기간}` 로딩 중·계열 없음 | `최근 3년` |
| `{기간}` 데이터 있음 | `{가장 이른 첫 달} ~ {가장 늦은 마지막 달}` (예 `2023-10 ~ 2026-10`). 첫 달=마지막 달이면 `{월}` 하나 |
| 부제 2 (`<p>`) | b1: `점선은 시장 벤치마크, 실선은 추천 포트폴리오입니다. 포트폴리오는 매월 목표 비중으로 리밸런싱하고 수수료·세금은 반영하지 않습니다.` |
| 부제 2 대체(b2 선택 시) | `점선은 시장 벤치마크, 실선은 추천 포트폴리오입니다. 포트폴리오는 각자의 리밸런싱 주기에 따라 비중을 맞추고 수수료·세금은 반영하지 않습니다.` |
| 알림 N1 | `표시할 데이터가 없는 계열: {이름}, {이름}` (`(벤치마크)` 접미 없이 이름만, 계열 순서) |
| 알림 N2 | `추천 포트폴리오 데이터를 불러오는 중이거나 불러오지 못했습니다. 지금은 벤치마크만 표시합니다.` |
| 알림 N3 | `계열마다 시작 달이 다릅니다(가장 이른 {YYYY-MM}, 가장 늦은 {YYYY-MM}). 최종 수익률은 같은 기간의 비교가 아닙니다.` — 표시된 계열의 첫 달이 모두 같지 않을 때만 |
| 범례 안내 | `범례의 이름을 누르면 해당 선을 숨기거나 다시 볼 수 있습니다.` + (숨김 계열이 있으면) ` 일부 포트폴리오는 처음에 숨겨져 있습니다.` |
| 범례 항목 | 벤치마크 `{티커} (벤치마크)`, 포트폴리오 `{이름}` |
| 오류 | 제목 `차트 데이터를 불러올 수 없습니다`, 본문 `잠시 후 다시 시도해 주세요.`, 버튼 `다시 시도` |
| 전체 빈 | 제목 `표시할 데이터가 없습니다`, 본문 `벤치마크와 추천 포트폴리오 데이터를 찾지 못했습니다.` |
| 로딩 sr-only | `벤치마크 비교 차트를 불러오는 중입니다` |
| 표 트리거 | `표로 보기` |
| 표 caption | `{마지막 달} 기준 누적 수익률입니다. 각 선은 자신의 첫 달을 0%로 둡니다.` |
| `aria` 템플릿 (`chart.accessibility.description`) | `{기간} 월별 누적 수익률 비교 선 차트. 각 선은 첫 달을 0%로 둡니다. 마지막 달 기준 {이름1} {값1}, {이름2} {값2}, ... . 자세한 값은 표로 보기에서 확인할 수 있습니다.` |

`aria` 템플릿을 채우는 규칙:

- `{기간}`은 부제 1과 같은 계산(위 표).
- 계열은 **데이터가 있는 전부**(범례 숨김과 무관), 마지막 점의 `y`를 `formatSignedPercent`로 만든 값. **값 내림차순**(툴팁·표와 같은 순서). 벤치마크는 이름 뒤에 ` (벤치마크)`.
- 항목 구분은 `, `(쉼표+공백), 마지막 항목 뒤는 `.`. 항목이 0개이면 `description`을 설정하지 않는다(이때는 차트 대신 빈 상태).
- 마지막 점이 계열별 마지막 달이 다를 수 있다(표의 `(YYYY-MM)` 규칙과 같음). 요약 문장에는 월을 붙이지 않고 "마지막 달 기준"이라고만 쓴다. 정확한 월은 표에 있다.
- 값 형식은 화면 표기와 같다(`+71.23%`, `0.00%`). 스크린리더가 `+`·`-`·`%`를 읽는 방식은 (가설, 미확인).

## 12. 표 보기 (Collapsible)

`ui/collapsible.tsx`의 `Collapsible`/`CollapsibleTrigger`/`CollapsibleContent`, `ui/table.tsx`의 `Table` 계열을 쓴다. 기본은 닫힘. 표는 **범례 숨김과 무관하게 8개 계열 전부**다.

| 항목 | 규칙 |
|---|---|
| 열(모든 폭 3열) | 1) `계열`: 선 모양 견본(SVG) + 이름 (+ 벤치마크 `(벤치마크)` `text-muted-foreground`) 2) `시작 달`: `YYYY-MM` 3) `최종 누적 수익률`: `formatSignedPercent(마지막 y)` |
| 견본 | JSX 인라인 `style` 금지(`design-check`) → `<svg width="16" height="8" aria-hidden="true" className="shrink-0"><line x1="0" y1="4" x2="16" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dash}/></svg>`. `dash`는 5.1의 `dashArray`(0이면 속성 생략) |
| 정렬 | 값 내림차순. 같으면 계열 순서. **데이터 없음 계열은 맨 아래**: `시작 달` `-`, 값 칸 `데이터 없음`(`text-muted-foreground`) |
| 마지막 달이 다른 계열 | 해당 계열이 전체 최대 마지막 달과 다르면 값 뒤에 ` (YYYY-MM)`(`text-xs text-muted-foreground`) |
| 값 칸 | `text-right tabular-nums`. 글자색 `text-foreground`(e1) |
| 헤더 | `TableHead`, 숫자 열은 `text-right`. 이름 열 셀은 `TableHead scope="row"`로 만들어 행 머리글로 읽히게 한다(가설: 스크린리더 읽기) |
| 이름 셀 줄바꿈 | `whitespace-normal`로 덮어쓴다(N12). 숫자 열은 기본 `whitespace-nowrap` 유지 |
| 폭 | 375px(카드 293px)에서 3열이 가로 스크롤 없이 들어가야 한다. 추정 폭: 숫자 두 열 합 약 156px, 이름 열이 약 137px로 줄며 줄바꿈 (추정, 10.2의 측정으로 확인) |
| caption | `TableCaption`(11절 문구). 기본 `caption-bottom mt-4 text-sm text-muted-foreground` |
| 닫힘 상태 | 표를 DOM에서 렌더하지 않아도 된다(Radix 기본). 접근성 요약은 표와 별개로 차트에 붙는다 |

**(d)를 "포함"으로 결정한 경우의 변형**(참고): 4열 `최대 낙폭`을 추가하고 `hidden sm:table-cell`로 640px 미만에서는 숨긴다(모바일 3열 유지). 값은 `formatSignedPercent(드로다운 %)`(항상 0 이하, 반올림 0이면 `0.00%`). 정의: 월별 가치 지수 `v_t = 1 + y_t/100`, 고점 `p_t = max(v_1..v_t)`, 최대 낙폭 `= min_t(v_t/p_t − 1) × 100`. 열 이름은 `최대 낙폭 (월말 기준)`. 예시 T6.

## 13. 예시 표 (테스트로 옮길 입출력)

순수 함수는 새 파일 `src/components/home/benchmarkChartModel.ts`에 둔다(14절 작업 2). 함수 이름은 예시이며 입력→출력만 기준이다. 퍼센트는 `utils.ts`의 `formatSignedPercent`를 그대로 쓴다.

### 13.1 y축 눈금 `formatAxisPercent(value: number): string`

규칙: `|value| < 1e-6`이면 `0%`. `|value − round(value)| < 1e-6`이면 정수 → `+N%`/`-N%`. 그 외는 `toFixed(1)`이고 결과가 `0.0`/`-0.0`이면 `0%`. 비유한수는 빈 문자열.

| # | 입력 | 기대 출력 |
|---|---|---|
| A1 | `0` | `0%` |
| A2 | `50` | `+50%` |
| A3 | `-10` | `-10%` |
| A4 | `100` | `+100%` |
| A5 | `2.5` | `+2.5%` |
| A6 | `-0.5` | `-0.5%` |
| A7 | `0.04` | `0%` |
| A8 | `-0.04` | `0%` |
| A9 | `12.0000001` | `+12%` |
| A10 | `NaN` | `` (빈 문자열) |

### 13.2 월 문자열·기간

`formatUtcMonth(ms)`: `new Date(ms).toISOString().slice(0, 7)`. `formatPeriod(startYm, endYm)`: 같으면 하나, 다르면 `{start} ~ {end}`.

| # | 입력 | 기대 출력 |
|---|---|---|
| M1 | `1735689600000` | `2025-01` |
| M2 | `1696118400000` | `2023-10` |
| M3 | `1790812800000` | `2026-10` |
| M4 | `formatPeriod('2023-10','2026-10')` | `2023-10 ~ 2026-10` |
| M5 | `formatPeriod('2026-10','2026-10')` | `2026-10` |

### 13.3 툴팁 행 `buildTooltipRows(monthMs, series, collapsed)`

입력 계열(월 `2025-06`, `monthMs`는 그 달 UTC 자정): 

| 계열 | kind | 해당 월 값 |
|---|---|---|
| 100% 주식형 | 포트폴리오 | `71.234` |
| VTI | 벤치마크 | `40` |
| 3펀드 포트폴리오 | 포트폴리오 | `38.5` |
| 은퇴자 안전형 | 포트폴리오 | `-0.004` |
| 채권 중심형 | 포트폴리오 | `-3.456` |
| QQQ | 벤치마크 | 해당 월 점 없음 |

| # | 항목 | 기대 |
|---|---|---|
| T1 | 행 순서와 텍스트 | `100% 주식형 +71.23%` → `VTI (벤치마크) +40.00%` → `3펀드 포트폴리오 +38.50%` → `은퇴자 안전형 0.00%` → `채권 중심형 -3.46%` → `QQQ (벤치마크) -` |
| T2 | 값 없음 행 | 맨 아래, 값 문자열 `-`, 행은 유지 |
| T3 | 숨긴 계열 제외 | `collapsed`에 `3펀드 포트폴리오`가 있으면 위 목록에서 그 행만 빠지고 순서 유지 |
| T4 | 월 어긋남 방지(N3) | VTI의 데이터가 `2025-01`부터이고 호버가 `2024-03`이면 VTI 행은 값 `-`(다른 달 값을 끌어오지 않음) |
| T5 | HTML | 결과 문자열에 `rounded-lg` 포함, `rounded-xl` 미포함. `text-foreground` 포함. 값 `<span>`에 `style="color` 미포함. 벤치마크 행에만 `(벤치마크)` 포함. 견본 클래스: VTI `border-dashed`, QQQ `border-dotted`, 포트폴리오 `border-solid`. 날짜 `2025-06` 포함 |

### 13.4 접근성 요약 `buildAriaDescription(series)` (`aria` 템플릿)

| # | 입력 | 기대 출력 |
|---|---|---|
| D1 | 100% 주식형(2023-10~2026-10, 마지막 `71.234`), VTI(2025-01~2026-10, 마지막 `40`) | `2023-10 ~ 2026-10 월별 누적 수익률 비교 선 차트. 각 선은 첫 달을 0%로 둡니다. 마지막 달 기준 100% 주식형 +71.23%, VTI (벤치마크) +40.00%. 자세한 값은 표로 보기에서 확인할 수 있습니다.` |
| D2 | 계열 0개 | `undefined`(설정하지 않음) |
| D3 | 마지막 값이 모두 `0` | `... 마지막 달 기준 A 0.00%, B 0.00%. ...` (순서는 계열 순서) |

### 13.3b 알림 `buildNotices(...)`

| # | 입력 | 기대 알림(순서 N1, N2, N3) |
|---|---|---|
| N-1 | 벤치마크 2개 시작 `2025-01`, 포트폴리오 시작 `2023-10` | `계열마다 시작 달이 다릅니다(가장 이른 2023-10, 가장 늦은 2025-01). 최종 수익률은 같은 기간의 비교가 아닙니다.` |
| N-2 | 모든 계열 시작 `2023-10` | 알림 없음 |
| N-3 | `monthlySeries.length === 0` | `추천 포트폴리오 데이터를 불러오는 중이거나 불러오지 못했습니다. 지금은 벤치마크만 표시합니다.` (N1에 포트폴리오 6개를 나열하지 않는다) |
| N-4 | `게으른 포트폴리오`만 빈 시리즈, 그 외 정상 | `표시할 데이터가 없는 계열: 게으른 포트폴리오` |
| N-5 | VTI·QQQ 데이터 없음 | `표시할 데이터가 없는 계열: VTI, QQQ` |

### 13.5 표 행 `buildTableRows(series)`

| # | 입력 | 기대 행(순서대로) |
|---|---|---|
| R1 | 100% 주식형(2023-10~2026-10, `71.234`), VTI(2025-01~2026-10, `40`), 3펀드(2023-10~**2026-09**, `38.5`), 게으른(빈 시리즈) | `100% 주식형 \| 2023-10 \| +71.23%` → `VTI (벤치마크) \| 2025-01 \| +40.00%` → `3펀드 포트폴리오 \| 2023-10 \| +38.50% (2026-09)` → `게으른 포트폴리오 \| - \| 데이터 없음` |

### 13.6 (d) 포함 시 최대 낙폭

| # | 입력 `y`(%) | 기대 |
|---|---|---|
| T6 | `[0, 10, 21, 5, 15]` | 지수 `[1, 1.1, 1.21, 1.05, 1.15]`, 고점 1.21, 최저 1.05 → `-13.22%` |
| T6b | `[0, 5, 10]` (계속 상승) | `0.00%` |

### 13.7 스타일 표 불변식 (단위 테스트)

| # | 검사 | 기대 |
|---|---|---|
| S1 | `PORTFOLIO_PRESETS`의 모든 `id`와 `BENCHMARK_TICKERS` 모든 티커가 스타일 표에 있음 | 참 |
| S2 | 스타일 표의 모든 색 키가 `twColor`로 `#000000`이 아님(VTI의 CSS 변수 색은 제외, fallback 키 `gray-500` 검사) | 참 |
| S3 | 8개 색(hex)이 서로 다름(VTI는 fallback 시 QQQ와 같아도 `dashArray`가 다름) | 색 또는 `dashArray`가 쌍마다 다름 |
| S4 | 계열 색 중 `red-*`/`green-*` 키 없음 | 참 |

## 14. 구현 작업 단위 (파일 단위, 같은 파일 두 작업 금지)

| 순서 | 작업 | 수정·생성 파일 | 의존 | 담당 범위 |
|---|---|---|---|---|
| 1 | 색 매핑 확장 | `src/lib/resource.ts` | 없음 | 6.3의 키 6개 **추가만**. 기존 항목·`#000000` 기본 동작 불변 |
| 2 | 순수 함수·스타일 표(신규) | `src/components/home/benchmarkChartModel.ts`, `src/components/home/benchmarkChartModel.test.ts` | 1 | 5절 스타일 표(키→스타일), `readCssColor`, `formatAxisPercent`, `formatUtcMonth`, `formatPeriod`, `legendFormatter`, `buildTooltipRows`/`buildTooltipHtml`, `buildAriaDescription`, `buildNotices`, `buildTableRows`, `escapeHtml`. 13절 예시를 테스트로. `formatSignedPercent`는 `utils.ts`에서 import(수정 금지) |
| 3 | 표 보기 컴포넌트(신규) | `src/components/home/benchmarkReturnTable.tsx` | 2 | 12절. `Collapsible` + `Table`. 행 데이터는 `buildTableRows` 결과를 prop으로 받는다 |
| 4 | 차트 본체 | `src/components/home/benchmarkCharts.tsx` | 1, 2, 3 | 5.2 계열 메타 구성(계산식 불변), 7절 옵션(`useMemo`), 8절 툴팁, 9·10절 상태·레이아웃, 11절 문구, `refetch` 사용, `containerClass` |
| 5 | 제목 간격 | `src/routes/_authenticated/index.tsx` | 없음 | 23행 `mb-4` → `mb-1` 한 줄. 다른 줄 불변(H-4와 같은 파일) |
| 6 | 리뷰어 교차 검토 | (수정 없음) | 1~5 | 15절 표 |

- 1·5는 서로 다른 파일이라 병렬 가능. 2는 1 뒤. 3은 2 뒤(타입·함수). 4는 마지막.
- 수정 금지: `src/components/chart/lineChart.tsx`, `src/lib/hooks/useMonthlySeries.ts`, `src/lib/backtestCalculator.ts`, `src/lib/data/portfolioPreset.ts`, `src/lib/utils.ts`, `src/styles.css`, `src/components/ui/*`.
- 4번에서 허용되는 계산 코드 변경은 (1) 프리셋 이름·키를 `PORTFOLIO_PRESETS[i]`에서 가져오는 것, (2) 빈 시리즈를 빼는 것, (3) `refetch` 구조분해뿐이다. 벤치마크·포트폴리오 누적 수익률 식과 `useMemo` 입력 데이터는 바꾸지 않는다.

## 15. 검증 체크리스트 (리뷰어용)

판정은 "통과 조건"을 그대로 만족하면 통과, 하나라도 어긋나면 실패. 브라우저 확인은 **800px 폭, Home**(게스트 계정 가능)과 **375px 폭**(10.2)에서 한다. 접근성 트리는 Chrome DevTools Accessibility 패널. "(결정)" 표시 항목은 사용자가 고른 안에 맞춰 판정한다.

### 15.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| B1 | 5.1 스타일 표가 키→스타일 객체로 존재하고 `twColor` 키 6개가 추가됨 | `git diff src/lib/resource.ts`: `+` 줄만 6개, `-` 줄 0. `pnpm exec vitest run src/components/home/benchmarkChartModel.test.ts`의 13.7 S1~S4 | 추가 키·hex가 6.3과 일치. 기존 10개 줄 diff 0. S1~S4 통과 |
| B2 | 색·선 모양이 이름(키)으로 매핑되고 인덱스·`series[0]?.name`을 쓰지 않음 | grep `colors\[index` / `index % colors.length` / `series\[0\]?.name` in `benchmarkCharts.tsx` → 0건. 코드에서 `colors`·`stroke.width`·`stroke.dashArray`·`series`가 같은 배열의 `map`으로 만들어짐 | grep 0건. 한 계열 배열에서 4개가 파생됨. 빈 시리즈가 있어도 다른 계열 색이 5.1과 같다(브라우저에서 한 프리셋을 임시로 제외해 색 비교하거나 단위 테스트) |
| B3 | 계열 색이 5.1·6.1과 같고 red/green 계열 키가 없음 | 브라우저: 차트 선 `path` 의 `stroke`(DevTools Elements, `.apexcharts-line` 계열)와 5.1 hex 대조. grep `red-\|green-` in `benchmarkChartModel.ts` 스타일 표 | 표시된 모든 선의 `stroke`가 5.1 hex와 일치(VTI는 `--foreground` 값). 스타일 표에 `red-`/`green-` 키 없음. 흰 배경 3:1 이상(6.1, 계산값 대조) |
| B4 | 벤치마크가 점선, 포트폴리오가 실선 | 브라우저: `.apexcharts-line`의 `stroke-dasharray`: VTI `6`, QQQ `2`, 포트폴리오 `0`(또는 속성 없음). 흑백(grayscale) 캡처에서 점선/실선 구분 | 값 일치. 흑백 캡처에서 벤치마크와 포트폴리오를 구분할 수 있음 |
| B5 | (결정 a) 기본 표시 계열 | 안 B: 처음 로드 시 선 5개(VTI, QQQ, 3펀드, 100% 주식형, 은퇴자 안전형), 범례 8항목 중 3개가 흐리게. 범례 클릭으로 켜짐/꺼짐. 안 A: 선 8개 | 결정한 안과 일치. 범례 클릭 후 부모 리렌더(예: 창 크기 변경 아님, 탭 전환·재포커스)에도 토글 상태가 유지됨(가설 확인 — 풀리면 B9 실패 사유 조사) |
| B6 | 툴바·줌 끔 | 브라우저: `.apexcharts-toolbar` 아이콘이 보이지 않음. 차트 드래그해도 줌되지 않음. grep `toolbar:` / `zoom:` in `benchmarkCharts.tsx` | `show: false`, `zoom.enabled: false`. 드래그 줌 없음 |
| B7 | y축 눈금·0% 기준선 | 13.1 A1~A10 단위 테스트. 브라우저: 눈금 라벨이 `+50%`/`0%`/`-10%` 형태(소수 둘 `100.00%` 없음), 0% 위치에 실선 1px(`.apexcharts-yaxis-annotation`)가 격자보다 짙게 보임 | A1~A10 통과. 눈금에 `.00%` 없음. 같은 라벨이 연속 중복되지 않음. 기준선 색 = `--muted-foreground` |
| B8 | x축: 제목 없음, `yyyy-MM`, UTC | 브라우저 x축 라벨이 `2025-01` 형태, 축 제목 "기간" 없음, y축 제목 없음. grep `datetimeUTC` → `true` | 확인됨. KST에서 라벨 월이 툴팁 월과 같음 |
| B9 | 옵션이 안정적(`useMemo`, 함수 참조 고정) | 코드: 옵션 객체가 `useMemo`, `formatter`/`legendFormatter`가 모듈 최상위 함수, 의존성이 `chartSeries`뿐. 브라우저: 부모 리렌더 중 `updateOptions` 재호출이 없음(React DevTools Profiler 또는 `console` 없이 범례 토글 유지로 간접 확인) | 구조 확인. 토글 상태 유지(B5) |
| B10 | 범례 위치·벤치마크 접미·반응형 | 브라우저: 범례가 위쪽 왼쪽, `VTI (벤치마크)`·`QQQ (벤치마크)`. 800px 글자 13px, 375px 12px(`.apexcharts-legend-text`의 `font-size`) | 확인됨. 범례가 카드 폭을 넘지 않음 |
| B11 | 툴팁이 월(x)로 값을 찾음(N3) | 13.3 T1~T4 단위 테스트. 브라우저: 벤치마크 시작 이전 달(예: 2024년)을 호버하면 VTI·QQQ 행이 `-`. 같은 달에서 모든 행이 그 월 값 | T1~T4 통과. 코드에 `series[idx][dataPointIndex]` 접근 없음(grep `dataPointIndex\]` 0건) |
| B12 | 툴팁 표기·정렬 | 13.3 T1·T2·T5 단위 테스트. 브라우저: 부호 포함, 값 내림차순, 벤치마크 `(벤치마크)`, 값 없음 `-` 맨 아래, 견본 모양이 선과 일치 | T1·T2·T5 통과. 반올림 0은 `0.00%` |
| B13 | 툴팁 모양(차이 C) | grep `rounded-xl` in `benchmarkCharts.tsx`·`benchmarkChartModel.ts` → 0건, `rounded-lg` 있음. grep `color:\${` / `style="color` → 0건. 브라우저: 값 글자색 = `--foreground`(Computed 스타일), Apex 바깥 테두리·그림자 이중 표시 없음 | 0건. 계산된 색이 `rgb(25, 28, 31)`. 이중 테두리·그림자 없음(스크린샷). 안 되면 8.2 마지막 행의 절차로 사용자에게 보고(자체 `styles.css` 수정 금지) |
| B14 | 높이 일원화(N1, N8) | grep `height: 400` / `chart.height` in `benchmarkCharts.tsx` → 0건. grep `h-80` → 0건. 래퍼 `h-96 md:h-[28rem]`가 한 곳. 브라우저: 로딩 스켈레톤·오류·빈·차트 영역의 `offsetHeight`가 같음. 로딩→완료 전환 중 차트 영역 아래 요소(알림·트리거)가 점프하지 않음 | 0건, 래퍼 한 곳. 800px에서 4개 상태 높이 모두 448±2, 375px에서 384±2. `.apexcharts-canvas` 높이 ≈ 래퍼 높이(±2, 가설 확인) |
| B15 | 부제·기간·가정 | 브라우저 화면 문구가 11절과 같음. 부제 1의 `{기간}`이 실제 데이터 첫·마지막 달. 13.2 M1~M5 단위 테스트 | 문구 일치. 로딩 중 `최근 3년`. 데이터 있으면 `YYYY-MM ~ YYYY-MM`. `index.tsx`의 `mb-1` 확인 |
| B16 | 알림 N1~N3 | 13.3b N-1~N-5 단위 테스트. 브라우저 확인은 가능한 상태만(실데이터에서 N3가 나올 것으로 예상) | N-1~N-5 통과. 알림이 차트 아래에 있고 로딩 후 차트 위치를 밀지 않음 |
| B17 | 로딩 상태 | 브라우저(네트워크 Slow 3G 또는 요청 차단 해제 전): `role="status"` 스켈레톤, `bg-muted animate-pulse rounded-lg`, 스피너 `p-12` 박스 없음. 접근성 트리에 `벤치마크 비교 차트를 불러오는 중입니다` | 확인. grep `CustomSpinner` in `benchmarkCharts.tsx` → import 포함 0건 |
| B18 | 오류 상태 | 브라우저: 벤치마크 요청을 차단(DevTools Network blocking)해 오류 유발. 카드가 9절 상태 2와 같음, `다시 시도` 동작, `<p>error</p>` 없음, 오류 원문 없음. grep `>error<` → 0건 | 문구·구조 일치. 제목 색이 `text-foreground`(`text-destructive` 아님). 클릭 시 재요청 발생 |
| B19 | 빈·부분 상태 | 코드 경로 확인 + 13.3b 테스트. 가능하면 DevTools에서 응답을 비워 확인 | 상태 3·4·5·6이 9절 표와 같다. 이름 `undefined`가 화면·툴팁·표·범례·접근성 문장 어디에도 나오지 않음(grep `undefined` 문자열 노출 경로 없음) |
| B20 | 접근성: Apex 기본 접근성 유지 + 요약 | 브라우저 접근성 트리: 차트 SVG가 `application` 역할이고 이름이 11절 `aria` 템플릿과 같음. 래퍼에 `role="img"` 없음(grep `role="img"` in `benchmarkCharts.tsx` → 0건). 범례 항목이 `button`으로 노출. Tab으로 SVG·범례에 포커스 이동, 포커스 표시가 보임, 화살표 키로 툴팁 이동 | D1·D2 단위 테스트 통과. `role="img"` 0건. 포커스 표시가 보임. 차트 호버 시 긴 네이티브 툴팁(`<title>`)이 뜨지 않음(뜨면 `description`을 `... 자세한 값은 표로 보기에서 확인할 수 있습니다.`만 남긴 짧은 문장으로 대체하고 사용자에게 보고) |
| B21 | 표 보기 | 13.5 R1 단위 테스트. 브라우저: `표로 보기` 버튼이 키보드(Enter/Space)로 열림, 3열, 값 내림차순, 데이터 없음 행 맨 아래, 견본이 선 모양과 일치. 375px에서 가로 스크롤 없음 | R1 통과. `aria-expanded`가 열림/닫힘에 따라 바뀜. 375px `scrollWidth <= clientWidth`. grep `style=\{\{` → 0건 |
| B22 | 375px | 10.2 표 전 항목 | 모든 항목 통과 |
| B23 | (결정 d) 최대 낙폭 | 제외 안: 표에 4열이 없다. 포함 안: 13.6 T6·T6b, 모바일 3열 유지 | 결정한 안과 일치 |
| B24 | (결정 b, c) 문구·색 소스 | b: 부제 2 문구가 선택한 안(11절). c2: grep `getComputedStyle` in `benchmarkChartModel.ts`와 SSR 가드 `typeof document`. `twColor('foreground'`) 호출 0건 | 일치. 없는 키로 `twColor`를 호출하는 곳 0건 |

### 15.2 회귀·공통

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | `lineChart.tsx` 미변경 | `git diff -- src/components/chart/lineChart.tsx` | 비어 있음 |
| G2 | 다른 화면 차트 불변 | `git diff --stat`에 `portfolioMetrics.tsx`, `routes/_authenticated/portfolio/$id.tsx` 없음. 두 화면을 그대로 열어 차트가 이전과 같음(툴바·툴팁 기본) | diff 0, 화면 동일 |
| G3 | 범위 밖 로직 파일 diff 0 | `git diff --stat -- src/lib/hooks src/lib/backtestCalculator.ts src/lib/data src/lib/utils.ts src/lib/server src/styles.css src/components/ui` | 비어 있음 |
| G4 | 변경 파일이 14절 목록 안 | `git diff --stat` + `git status` | 수정: `resource.ts`, `benchmarkCharts.tsx`, `index.tsx`. 신규: `benchmarkChartModel.ts`, `.test.ts`, `benchmarkReturnTable.tsx`. 그 외 없음 |
| G5 | `index.tsx` 변경이 한 줄 | `git diff -- src/routes/_authenticated/index.tsx` | `mb-4` → `mb-1` 한 줄 외 변경 없음 |
| G6 | 계산식 불변 | `git diff -- src/components/home/benchmarkCharts.tsx`에서 `(data.close - baseVal) / baseVal`, `baseVal`, `cumulativeReturnsPercent` 줄이 변경되지 않음 | 해당 줄 diff 0 |
| G7 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0, 위반 0건 |
| G8 | 타입·린트·테스트 | `pnpm check` (tsc → eslint → design-check → vitest) | 종료 코드 0 |
| G9 | 무채색 하드코딩·인라인 스타일 없음 | grep `style=\{\{`, `(bg\|text\|border)-(white\|black\|gray)` in 변경 파일 | 0건. (문자열 HTML 견본의 `style="border-color:..."`는 허용) |
| G10 | `twColor` 기존 동작 불변 | 기존 키 10개 값 불변, `#000000` 기본 유지 | 추가 외 변경 없음 |
| G11 | `console.log`·`console.warn` 추가 없음 | grep `console\.` in 변경 파일 | 신규 0건(기존 `console.warn`은 유지 허용) |
| G12 | 시장 현황(H-2) 불변 | `git diff -- src/components/home/trendList.tsx` | 비어 있음 |

## 16. 범위 밖 사실과 영향 메모 (결정은 사용자 몫)

| 항목 | 사실 | 이번 범위에 넣으면 화면이 어떻게 달라지나 |
|---|---|---|
| 확인 사항 5 (벤치마크 시작 25-01) + 차이 E (기준 시점 불일치) | 벤치마크는 자기 첫 달 종가 = 0%, 프리셋은 공통 첫 달 = 0%(코드 확인). 데이터 쪽 시작 시점은 미확인(`benchmark_data` 24년 누락 추정, 데이터 미확인) | (1) 데이터를 보충하면 N3 알림이 사라지고 벤치마크 선이 3년 전부터 그려진다. (2) 모든 계열을 가장 늦은 시작 달로 다시 0% 기준을 잡으면 모든 선이 같은 점에서 출발해 끝 값을 그대로 비교할 수 있다. 대신 포트폴리오 선이 짧아진다(최근 약 1.8년 등, 시작 달에 따라). 이 명세의 N3 알림이 그 사이를 메운다 |
| 12번 리밸런싱 | 차트는 모든 프리셋을 월 1회 리밸런싱으로 그린다(코드 확인). `checkRebalanceCondition`은 분기·반기·연 단위를 지원한다(코드 확인) | 프리셋별 주기로 바꾸면 `useMonthlySeries`가 포트폴리오마다 주기를 써야 한다(범위 밖). 선 모양이 달라지고(분기·반기 포트폴리오가 덜 자주 비중을 맞춘다) 부제 2를 b2로 바꿔야 한다 |
| 차이 F | `getCommonMonths`가 가격이 없는 달을 이미 걸러 `return`은 현재 흐름에서 실행되지 않는다(`01-manager-brief.md`) | 이번 화면은 영향 없음. 방어 코드를 고치면 화면 변화는 없고 코드만 안전해진다 |
| N10 가격 기준 | 벤치마크 `close` vs 포트폴리오 `adj_close` | `close`가 배당 미반영이라면 벤치마크가 포트폴리오보다 낮아 보인다. 데이터 확인 후 부제에 "수정 종가 기준"을 적을지 정한다 |
| 프리셋 로딩 상태 | `useMonthlySeries`가 로딩·오류·없음을 `[]` 하나로 돌려준다 | 상태를 내보내게 바꾸면 상태 3의 알림 N2를 "불러오는 중" 스켈레톤 선과 "불러오지 못함" 문구로 나눌 수 있다 |

## 17. 확인이 필요한 사항 (추정·가설·결정)

| # | 내용 | 종류 | 영향 |
|---|---|---|---|
| 1 | (a) 기본 표시 안 A/B/C | 사용자 결정 | 5.1 `기본 표시`, 11절 범례 안내, B5 |
| 2 | (b) 부제 가정 b1/b2 | 사용자 결정 | 11절 부제 2 |
| 3 | (c) 무채색 c1/c2/c3 | 사용자 결정 | 5.1 VTI 색, B24 |
| 4 | (d) 표에 최대 낙폭 | 사용자 결정 | 12절, B23 |
| 5 | (e) 값 글자색 e1/e2 | 사용자 결정 | 8절, 12절 |
| 6 | (f) `index.tsx` `mb-1` 한 줄 수정 허용 | 사용자 결정 | 작업 5. H-4와 같은 파일 |
| 7 | (g) 직선 보간, (h) UTC 월 | 디자인 판단(사용자 확인 권장) | 7절 `stroke.curve`, `datetimeUTC` |
| 8 | 벤치마크 `close`가 수정 종가인지 | 데이터 미확인 | 부제 문구, 두 선 비교의 신뢰성 |
| 9 | 벤치마크 25-01 시작이 데이터 누락인지 의도인지 | 데이터 미확인 | N3 알림, 16절 |
| 10 | `height="100%"`가 `h-full` 래퍼 높이를 따르는지 | 가설 | B14 |
| 11 | 처음부터 숨긴 계열(`hidden: true`)이 `collapsedSeriesIndices`에 들어가는지, 리렌더에도 토글 상태가 유지되는지 | 가설 | 8.1-3, B5, B9 |
| 12 | `.apexcharts-tooltip` 바깥 상자를 `!` 유틸리티로 지울 수 있는지, 툴팁이 컨테이너 안에 붙는지 | 가설 | B13. 실패 시 `styles.css` 한 규칙이 필요할 수 있다(사용자 결정) |
| 13 | SVG `<title>`이 네이티브 툴팁으로 뜨는지, 스크린리더가 `application` 역할의 이름을 어떻게 읽는지 | 가설 | B20 대체안 |
| 14 | 범례 항목의 영어 `aria-label`("… visible. Press Enter or Space to toggle.")은 라이브러리 고정 문자열 | 코드 확인, 변경 불가 | 한국어 스크린리더 사용자에게 영어로 읽힘. 범위 밖(추가 제안) |
| 15 | `legend.markers`가 `dashArray`를 보여 주지 못한다 | 가설 | 범례 `(벤치마크)` 접미로 보완 |
| 16 | `xaxis.labels` 좁은 폭에서 `yyyy-MM`이 겹치는지 | 가설(Apex `hideOverlappingLabels` 기본) | 10.2 |
| 17 | Apex `responsive.breakpoint`가 창 너비 기준인지 | 가설 | 7절 모바일 범례 |
| 18 | `green`/`teal` 후보 제외로 6색 팔레트가 확정됐는지, 색약 사용자 실사용 검증 | 시뮬레이션만 함(ΔE76, 추정 임계) | 6.2. 실제 색약 사용자·시뮬레이터 도구 확인 권장 |
| 19 | `orange-600`·`amber-700`·`pink-700`이 `red-700`과 가까워 "하락"으로 읽힐 가능성 | 추정 | 6.2 |
| 20 | `PORTFOLIO_PRESETS`와 `monthlySeries` 인덱스 정렬(N14)이 항상 성립하는지 | 코드 확인(`portfolio.map`), 데이터 없을 때만 `[]` | 5.2-3 |
| 21 | 브라우저에서 실제로 보지 못함(전 항목) | 미확인 | 15절 전체가 구현 후 확인 항목 |
| 22 | 시간대 UTC- 월 어긋남(N7) | 추정, 미재현 | (h) |

### `home.md` H-3 갱신 시 바꿀 문장 (이번에는 수정하지 않음)

| home.md 위치 | 현재 문장 | 바꿀 내용 |
|---|---|---|
| H-3 문제 1 (57행) | `색은 red, blue, green, purple, orange, indigo, pink, teal 순서` | 유지. 근거 추가: 색약 시뮬레이션 6색 최소 색차 9.3(계산값) |
| H-3 문제 6~8 | 기간·상태·높이 | 이 명세 11절 문구, 9절 상태표, 10절 높이로 대체 |
| H-3 문제 10 (66행) | `forEach 내부 return … 어긋날 수 있다(추정)` | 차이 F: `getCommonMonths`가 걸러 현재 흐름에서 실행되지 않음(코드 판독) |
| 같은 문제 10 | (언급 없음) | 추가: 벤치마크·프리셋의 기준 시점 불일치(차이 E), 가격 기준 `close` vs `adj_close`(N10) 미확인 |
| H-3 개선안 1 (69행) | `색은 foreground와 gray-500(twColor에 이미 존재)`, `dashArray: [6, 4]` | `twColor`에 `foreground` 없음(차이 A) → `getComputedStyle('--foreground')`(c2) + `gray-500`. `dashArray`는 계열별 숫자 `VTI 6, QQQ 2`(N6) |
| H-3 개선안 2 (70행) | `blue-600, orange-500, purple-500, teal-500, pink-500 … 6번째는 긴 점선` | `sky-600, orange-600, purple-700, cyan-700, amber-700, pink-700`(`twColor` 6키 추가). 기본 표시 5개(안 B). 포트폴리오는 모두 실선 |
| H-3 개선안 3 (71행) | `toolbar.show: false(또는 zoom.enabled: false)` | 둘 다 끈다(`zoom.enabled: false` 포함) |
| H-3 개선안 4 (72행) | `toFixed(0)%`, `annotations.yaxis … muted 톤` | `formatAxisPercent`(정수 `+50%`/`0%`/`-10%`, 비정수는 소수 1자리), 기준선 `--muted-foreground` 1px 실선 |
| H-3 개선안 5 (73행) | 툴팁 항목 | 값을 x(월)로 찾는다(N3), `text-foreground`, 선 모양 견본, 값 없음 `-` 맨 아래, `rounded-lg` |
| H-3 개선안 6 (74행) | `최근 3년 · 월별 누적 수익률 · 점선은 …(월 1회 리밸런싱 가정)` | 11절 부제 1·2(기간은 데이터 기준 `YYYY-MM ~ YYYY-MM`) + 차트 아래 알림 N1~N3 |
| H-3 개선안 7 (75행) | `오류 … 제목 "차트 데이터를 불러올 수 없습니다"`, 오류 색 | 제목 `text-foreground`(대비), 높이 래퍼와 동일, 빈 상태 문구 `표시할 데이터가 없습니다` |
| H-3 개선안 8 (76행) | `h-80 md:h-96` 한 곳 | `h-96 md:h-[28rem]` 래퍼 한 곳 + `containerClass="w-full h-full"` |
| H-3 개선안 9 (77행) | `role="img"` + `aria-label` | `role="img"` 금지(N4). `chart.accessibility.description`. 표는 3열(계열 / 시작 달 / 최종 누적 수익률) |
| 4절 확인 사항 5·6·7 | 상태 미해결 | 5: 16절(결정 대기), 6: 결정 (a), 7: 결정 (b) + 12번 사실 |
| 3절 묶음 C (158행) | `benchmarkCharts.tsx` 단일 | `resource.ts`, `benchmarkChartModel.ts`(+test), `benchmarkReturnTable.tsx`, `benchmarkCharts.tsx`, `index.tsx`(한 줄) |

## 18. 추가 제안 (범위 밖, 짧게)

- 상세·백테스트 화면의 `LineChart` 호출도 툴바·툴팁·접근성 기본값이 같다. `role="img"` 래퍼 대신 `chart.accessibility.description`을 쓰는 방식을 공통 가이드로 정리하면 좋다.
- Apex 범례의 영어 `aria-label`(N4)은 라이브러리 고정 문자열이다. 한국어 지원이 필요하면 별도 항목으로 다룬다.
- `twColor`의 없는 키 → `#000000` 동작은 조용한 실패를 만든다. 별도 항목에서 경고 또는 타입 제한(리터럴 유니온)을 검토.
- `index.tsx`·`portfolioList`·`portfolioPresets`의 `rounded-xl` 카드는 research의 Card `rounded-lg` 기준과 다르다(M-3 범위).
