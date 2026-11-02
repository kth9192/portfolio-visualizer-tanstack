# 시장 분석 (`/market`) 디자인 명세

- 대상: `src/routes/_authenticated/market/index.tsx`(`RouteComponent`), `src/components/market/*`(`rankChangeCard.tsx`(구 `raiseCard.tsx`·`lowerCard.tsx`), `cardTicker.tsx`, `hotCard.tsx`, `capSortedTable.tsx`, `marketTrendTable.tsx`, `usTreeMap.tsx`, `sectionStatus.tsx`, `companyLogo.tsx`), 공용 `src/components/chart/treeMapChart.tsx`(사용처는 `usTreeMap.tsx` 하나뿐, 코드 확인), `src/components/ui/table.tsx`
- 근거: 사용자(메인 세션)가 개발 서버에서 관찰한 내용(2026-11-02, 데이터 기준 2026-10-30)과 스크린샷 6장 + 코드 대조. 스크린샷은 모두 직접 열어 봤다. 표시: **(스크린샷 확인)**, **(코드 확인)**, **(계산값)**, **(추정)**, **(가설)**. 화면을 직접 조작하지는 못했다.
- 스크린샷의 "1024px"는 800px 폭 이미지로 내려온다(사이드바 포함). 표 영역 폭은 그 이미지에서 약 511px, 실제로는 약 650px로 환산된다 **(계산값, 추정)**.
- 기준 체계: `docs/research.md` 「스타일 시스템」(Tailwind v4 + shadcn 토큰, Pretendard, 미국식 초록=상승·빨강=하락, `text-green-700`/`text-red-700`, 금액·퍼센트 표기 `formatUsd`·`formatSignedPercent`·`formatUsdCompact`, 표는 컨테이너 폭으로 대응, 인라인 `style` 금지), `docs/design/home.md`·`backtesting.md`에서 정한 것(차트 툴팁 `rounded-lg`, 로딩 스켈레톤 `role="status"` + sr-only, 표로 보기·차트 접근성 설명, 제목 H1→H2→H3, 포커스 가능한 스크롤 영역). 새 토큰·라이브러리는 만들지 않는다.
- 관찰 번호(1~8)는 메인 세션 전달 순서다. 아래 항목에 `(관찰 n)`으로 붙인다.

## 1. 요약 (가장 중요한 문제 3개)

1. **「상승 종목」「하락 종목」은 가격이 아니라 시가총액 순위의 오르내림인데 화면 어디에도 그렇게 적혀 있지 않다.** 같은 화면의 트리맵에서 AAPL은 -1.23%로 내렸는데 「상승 종목」 카드에 있다. 초록 상승 화살표 아이콘과 합쳐져 가격 상승으로 읽힌다. 코드 확인: `change`는 `전일 순위 - 오늘 순위`다(`marketService.server.ts` 136행). 카드는 `change > 0`/`< 0`만 거른다. (H-1)
2. **트리맵을 읽을 수 없다.** 타일 글자가 흰색인데 연한 타일(2% 이하)에서 대비가 1.6~2.1:1이고, 작은 타일은 글자가 잘리거나 세로로 눕는다. 타일 크기(시가총액)·색(전일 대비 가격 변동) 기준과 범례가 없고, 차트에 대한 대체 설명이 없다. (H-2)
3. **좁은 폭에서 표가 잘린다.** 375px에서 순위표의 시가총액 열이 잘려 보이고(스크린샷 확인), 거래 동향 표는 가로 스크롤(309/459)이다. 1024px에서는 현재가가 숨고 종목명이 `NVIDIA Corp...`로 잘린다. (H-3)

## 2. 문제 목록

### H-1. 「상승/하락 종목」의 의미 혼동과 순위 변동 표기 — 우선순위 높음

> **반영(2026-11-02, 결정 1 안 B).** 두 카드를 `rankChangeCard.tsx` 하나로 합쳤다(`raiseCard.tsx`·`lowerCard.tsx` 삭제). 제목·설명·`ChevronsUp/Down`·칩 `AAPL +1`(sr-only 「순위 N계단 상승」)·개수는 제목 줄·0개 문구, 칩은 `ul`/`li`와 키보드 포커스 툴팁. 순위표는 머리글 「순위 변동」(한 줄), 배지 `ChevronUp/Down`·sr-only, `isNew`면 「신규」. 안 B의 「등락률」 열은 `@xl`부터 보인다(375px에서는 숨김). 등락률 계산은 트리맵과 같은 `buildPriceChangeMap`(`marketChangeModel.ts`)이다.

- 위치: `raiseCard.tsx`, `lowerCard.tsx`, `cardTicker.tsx`, `capSortedTable.tsx`(순위 변동 열). 정의: `src/lib/server/marketService.server.ts` 121~156행
- 문제 (관찰 2·3):
  1. (코드 확인) 카드 제목 「상승 종목」「하락 종목」, 아이콘 `TrendingUp`(`text-green-700`)/`TrendingDown`(`text-red-700`)은 모두 가격 방향을 떠올리게 한다. 데이터는 `change`(순위 변동)다. 같은 화면 트리맵과 모순되어 보인다.
  2. (코드 확인) 순위표의 변동 열 머리글이 비어 있다(`<TableHead className="w-16"></TableHead>`). 배지 `↗ +1`이 순위 변동이라는 설명이 없고, 스크린리더에는 「플러스 1」만 읽힌다. 배지에도 `TrendingUp` 아이콘을 쓴다.
  3. (코드 확인) `isNew`(전일 목록에 없던 신규 진입)는 서비스가 계산하지만(121행) 화면이 쓰지 않는다. 신규 진입은 `change: 0`이라 「—」(변동 없음)로 보인다. 틀린 정보다.
  4. (코드 확인) 푸터 「전체 7개 중」은 문장이 끝나지 않는다. 0개일 때는 목록 자리에 `-`만 나온다.
  5. (코드 확인) 카드의 티커 칩이 `cursor-pointer` + `hover:bg-foreground hover:text-background`라 눌리는 것처럼 보이지만 아무 동작이 없다. 종목명 툴팁은 `focusable`이 아니라 키보드로 볼 수 없다.
- 사용자 영향: 가격이 올랐다고 믿고 「상승 종목」을 보는 사용자가 틀린 결론을 낸다. 이 서비스는 "빠르고 정확히 이해"가 목표인데 첫 화면 첫 카드가 반대로 읽힌다.
- 개선안 (결정 1에서 안을 고른다. 아래는 추천안 A 기준):
  - 카드 제목 `순위 상승 종목` / `순위 하락 종목`, 제목 아래에 설명 한 줄 `text-xs text-muted-foreground`: 「시가총액 순위가 전 거래일보다 오른 종목」 / 「…내린 종목」.
  - 아이콘은 가격 쪽(Home의 `ArrowUp`/`ArrowDown`, 시장 현황)과 다르게 lucide `ChevronsUp`/`ChevronsDown`(`size-4`, `aria-hidden`)으로 바꾼다. 색은 `text-green-700`/`text-red-700` 그대로(순위가 오르면 초록, 내리면 빨강, 미국식 규칙을 따른다). 순위표 변동 배지의 아이콘도 `ChevronUp`/`ChevronDown`(`size-3`, `aria-hidden`)으로 맞춘다.
  - 푸터는 목록 위쪽 제목 줄 오른쪽으로 옮겨 `7개`(`text-xs text-muted-foreground`)로 쓴다. 푸터 줄 「전체 N개 중」은 지운다. 0개면 `-` 대신 「순위가 오른 종목이 없습니다」/「…내린 종목이 없습니다」(`text-sm text-muted-foreground`)를 쓰고 개수는 숨긴다.
  - 칩은 `ul`/`li`로 만들고 `cursor-pointer`·`hover:bg-foreground hover:text-background`를 지운다. 칩 안에 변동 폭을 함께 쓴다: `AAPL +1`, `NVDA -1`(숫자 `text-xs`, 초록/빨강 `text-green-700`/`text-red-700`, 칩 테두리·배경은 지금대로 `border border-border bg-card rounded-full px-3 py-1`). sr-only 「순위 1계단 상승」. 목록 순서는 순위표와 같게 `rank` 오름차순.
  - 종목명 툴팁(`CustomTooltip`)은 `focusable`로 바꿔 키보드 포커스로도 열리게 한다(`triggerLabel`은 `AAPL Apple Inc.`).
  - 순위표 변동 열: 머리글 `순위 변동`(보이게, `text-right`에서 `text-left`), 배지에 sr-only 「순위 N계단 상승/하락」·「순위 변동 없음」을 붙이고 `hover:bg-green-200`·`hover:bg-red-200`은 지운다(눌리지 않는다). `isNew`면 `Badge variant="outline"` 「신규」(sr-only 「신규 진입」). 이전 데이터가 없을 때(`!hasComparison`)는 지금처럼 비운다.
  - 결정 1의 안 B를 고르면: 순위표에 「등락률」 열을 더한다(H-2·결정 2와 같은 계산).
- 우선순위: 높음
- 구현 난이도: 컴포넌트 구조 변경(문구·아이콘·칩 구조). 안 B는 데이터 파생(순수 계산 함수 하나)이 필요하다.

### H-2. 트리맵: 글자 대비·작은 타일·기준 설명·범례·대체 설명 — 우선순위 높음

> **반영(2026-11-02).** 7단계 색·글자색은 `TREEMAP_TONES`(`marketChangeModel.ts`)이고 `twColor`에 키 8개를 더했다(어두운 글자는 `--foreground` 대신 `gray-900` 고정: 타일 색이 테마와 무관하므로). 7쌍 대비 4.5:1 이상은 테스트로 묶었다. 설명문·「N개 중 M개」·범례·툴팁 형식(`formatUsd`·`formatSignedPercent`·시가총액)·접근성 설명·로딩 스켈레톤·간격·hex 제거를 반영했고, 툴팁 종목명은 이스케이프한다(9절 제안). 외부 동작 관측: (1) 가설과 달리 `dataLabels.style.colors` 배열만으로는 타일마다 색이 바뀌지 않는다. Apex는 계열 인덱스로 고르고, `dataLabels.distributed: true`일 때만 데이터 인덱스로 고른다(`apexcharts/src/modules/DataLabels.js`, 브라우저에서 확인). (2) Apex는 라벨이 타일보다 넓고 높이에는 들어가면 라벨 그룹(`g.apexcharts-data-labels`)을 세로로 눕힌다(`Treemap.js` `rotateToFitLabel`). `format: 'truncate'`도 세로 방향을 고르고 두 줄 라벨을 한 줄로 합쳐서 쓰지 않았다. 비율 규칙 뒤에도 375px에서 ABBV가 눕혀져, 눕힌 라벨만 CSS로 숨긴다. 1024px·375px에서 잘리거나 누운 라벨 0개를 확인했다.

- 위치: `usTreeMap.tsx` 28~36행(색), 63~78행; `treeMapChart.tsx` 14~110행(기본 옵션, 라벨, 툴팁), 116행(`height={600}`); `src/lib/resource.ts`(`twColor`)
- 문제:
  1. (스크린샷 확인, 코드 확인) 라벨 색이 모든 타일 `#fff` 고정이다. 타일 색 `#EF9A9A`·`#A5D6A7`(±2% 이내)은 흰 글자와 대비가 약 2.1:1과 1.6:1 **(계산값)**, `#66BB6A`는 2.3:1, `#de5454`는 3.9:1, `#00B248`은 2.6:1이다. AA(4.5:1) 통과는 `#db2a2a` 하나뿐이다. 스크린샷에서도 JPM·TSLA·V·WMT 라벨이 흐리다.
  2. (스크린샷 확인, 관찰 6) CSCO·CVX·COST·ORCL·PLTR·MA·ABBV 타일은 라벨이 반으로 잘리고 KO는 세로로 누워 있다. 라벨은 타일 크기를 보지 않고 14px 2줄을 항상 그린다(`dataLabels.formatter`는 타일 크기를 모른다). 375px에서는 더 심하다(스크린샷 확인, 폭 약 309px × 높이 600px 고정).
  3. (코드 확인) 타일 크기는 시가총액(`y = marketCap / 1e8`), 색은 전일 대비 가격 변동인데, 카드에 제목 「미국 시장 대형주 변동」만 있다. 사용자는 "가장 많이 움직인 종목이 크다"고 읽을 수 있다. 색 단계 기준(±2%·±5%)을 알려 주는 범례가 없다. 코드의 `legend.show: false`.
  4. (코드 확인) 접근성: 차트에 대체 설명이 없다. 라벨 문자열은 `toFixed(2)` 직접 사용(`treeMapChart.tsx` 67~69, 99행), 툴팁 현재가는 `$${toFixed(2)}`(천 단위 구분 없음, `formatUsd` 아님), 변동 색은 `meta.change >= 0 ? 'text-green-700' : 'text-red-700'`라 0.00%도 초록이다. 타일 색을 정하는 `pct === 0` 비교도 반올림 전 값이라, 라벨은 `+0.00%`인데 연한 초록인 경우가 생긴다.
  5. (코드 확인) 색이 `usTreeMap.tsx`(7개)·`treeMapChart.tsx`(`#AB3534`·`#000000`·`#2AB642`·`#fff`)에 hex로 하드코딩돼 있다. `twColor`를 쓰는 규칙과 다르다. `treeMapChart.tsx`의 `colorScale`은 `fillColor`가 개별 지정돼 쓰이지 않는 코드다(사용처 한 곳, 코드 확인).
  6. (코드 확인) 비교 스냅샷에 없는 종목(신규 진입)은 조용히 빠진다(`usTreeMap.tsx` 21행). 화면이 몇 개를 그렸는지 알려 주지 않는다. 순위 로딩 중에는 트리맵 자리가 없다가 나타나 레이아웃이 밀린다(`index.tsx` 136행).
  7. (코드 확인) 트리맵 카드는 `space-y-8` 밖에 있어 앞 카드와 간격이 24px(`PageContainer`의 `gap-6`)이고 다른 카드 사이는 32px이다.
- 사용자 영향: 가장 크게 읽히는 시각 요소인데 대부분의 타일에서 값을 읽을 수 없고, 무엇이 크기·색인지 몰라 해석이 틀어진다. 스크린리더 사용자는 내용을 알 수 없다.
- 개선안:
  - **설명문**: 제목 아래 `p.text-sm.text-muted-foreground`: 「타일 크기는 시가총액, 색은 전 거래일 대비 가격 변동입니다.」 비교 가능한 종목이 순위 종목보다 적으면 한 줄 덧붙인다: 「N개 중 M개 종목을 표시합니다(전 거래일 순위에 없던 종목은 제외).」
  - **색 단계(7개, 새 토큰이 아니라 Tailwind 팔레트 값)**: 아래 hex를 `twColor`에 키로 더한다(`resource.ts`, 지금 `green-500`은 `#10b981`(실제로는 에메랄드)이라 쓰지 않는다). 단계 경계는 지금 코드와 같다(>5, >2, >0, 0, <0, <-2, <-5). 단, **판정은 표시 문자열 기준**(`Number(pct.toFixed(2))`이 0이면 보합)으로 해서 라벨과 색을 맞춘다.

    | 단계 | 타일 색 | 글자색 | 대비 (계산값, 근사) |
    |---|---|---|---|
    | +5% 초과 | `green-700` `#15803d` | 흰색 | 약 5.0:1 |
    | +2% 초과 ~ +5% | `green-400` `#4ade80` | 어두운 글자 | 약 9:1 |
    | 0% 초과 ~ +2% | `green-200` `#bbf7d0` | 어두운 글자 | 약 14:1 |
    | 0% (보합) | `gray-500` `#6b7280` | 흰색 | 약 4.8:1 |
    | -2% ~ 0% 미만 | `red-200` `#fecaca` | 어두운 글자 | 약 12:1 |
    | -5% ~ -2% | `red-400` `#f87171` | 어두운 글자 | 약 7:1 |
    | -5% 미만 | `red-700` `#b91c1c` | 흰색 | 약 6.5:1 |

    어두운 글자는 `--foreground`(`readCssColor('--foreground', ...)`, Home이 쓰는 `benchmarkChartModel.ts`의 함수), 흰 글자는 `--card`. `#fff`·`#000000`을 직접 쓰지 않는다. 글자색은 `dataLabels.style.colors`에 타일 순서대로 배열로 준다 **(가설: 개별 타일 배열 적용은 ApexCharts 동작을 브라우저에서 확인해야 한다. 안 되면 구현자가 보고하고 단계별 글자색을 한 가지로 통일하는 대안을 다시 정한다)**. 대비 값은 구현자가 계산 스크립트로 검증한다(체크리스트 B2).
  - **작은 타일 라벨 규칙**: 타일이 차지하는 비율 `share = marketCap / 전체 합`을 `meta.share`로 넣고, `dataLabels.formatter`에서 `share >= 0.03`이면 `[티커, +1.23%]`(12px), `0.012 <= share < 0.03`이면 `[티커]`만, 그보다 작으면 빈 라벨을 쓴다. 라벨이 없는 타일은 툴팁과 표로 확인한다. 임계값은 600px 높이에서 1024px·375px 둘 다 라벨이 잘리지 않는 값으로 구현자가 브라우저에서 조정한다 **(추정, 계산값 아님)**. 세로로 누운 라벨이 남지 않아야 한다(확인 B3).
  - **범례(Apex 범례 말고 카드 안 HTML)**: 차트 아래 `ul.flex.flex-wrap.gap-x-4.gap-y-1.text-xs.text-muted-foreground`에 7칸. 칸마다 `size-3 rounded-sm` 견본(위 표의 Tailwind 클래스 `bg-green-700`·`bg-green-400`·`bg-green-200`·`bg-muted-foreground`(보합)·`bg-red-200`·`bg-red-400`·`bg-red-700`, 인라인 `style` 금지) + 글자 `+5% 초과`, `+2% ~ +5%`, `0% ~ +2%`, `0%`, `-2% ~ 0%`, `-5% ~ -2%`, `-5% 미만`. 색만으로 전하지 않는다(글자가 있다). 견본 클래스 색과 `twColor` hex는 같은 Tailwind 팔레트라 거의 같다(차이가 눈에 띄면 구현자가 알린다).
  - **툴팁**: 구조는 지금과 같다(`bg-card border border-border rounded-lg`). 값만 규칙에 맞춘다. 현재가 `formatUsd`, 변동 `formatSignedPercent`, 색은 `directionOf`로 초록/빨강/`text-muted-foreground`, 줄 하나를 더한다: 「시가총액: $4.94T」(`formatUsdCompact`). 라벨도 `formatSignedPercent`를 쓴다.
  - **접근성**: `chart.accessibility.description`(Home `benchmarkCharts.tsx` 184행과 같은 경로)에 요약을 넣는다: 「시가총액 상위 N개 종목의 전 거래일 대비 가격 변동. 상승 a개, 하락 b개, 보합 c개. 가장 많이 오른 종목 {티커} +x.xx%, 가장 많이 내린 종목 {티커} -y.yy%. 전체 값은 시가총액 순위 표에서 확인할 수 있습니다.」 대체 표는 결정 2.
  - **로딩·간격**: 순위 로딩 중에는 `SectionLoading`(`h-[37.5rem]`, 라벨 「대형주 변동을 불러오는 중입니다」)을 같은 자리에 둔다. 트리맵 카드를 `space-y-8` 안으로 옮겨 간격을 맞춘다. 순위가 실패하면 지금처럼 트리맵은 숨기고 위쪽 오류 한 곳만 알린다.
  - 모바일: 높이 `600`은 유지하고(공용 `treeMapChart.tsx`의 `height`를 건드리지 않는다), 위 라벨 규칙으로 잘림을 없앤다. 모바일 전용 구성(상위 N개만 등)은 9절 추가 제안.
  - 하드코딩 hex 제거: `treeMapChart.tsx`의 `colorScale`과 `colors: ['#fff']`는 지운다. `usTreeMap.tsx`는 위 `twColor` 키로 바꾼다.
- 우선순위: 높음
- 구현 난이도: 컴포넌트 구조 변경 + 차트 옵션 변경(색·라벨·툴팁·접근성)

### H-3. 좁은 폭에서 표가 잘림 — 우선순위 높음

> **반영(2026-11-02, 결정 3 (a)·4).** 순위표: 등락률·현재가 `@xl`, 로고·종목명·거래량 `@3xl`, 티커 열 `@3xl:w-32`, 종목명 `max-w-20 @xl:max-w-40` + `title`. 측정: 375px 309/309(스크롤 없음), 1024px 654/654(등락률·현재가 표시). 거래 동향: 종목명 `@xl` 미만 숨김, 머리글 줄바꿈 허용, 힌트 문구, 스크롤 영역 `role="region"`·`tabIndex=0`·포커스 링(`ui/table.tsx`에 선택 prop `containerProps`). 375px 스크롤폭 459 → 374.

- 위치: `capSortedTable.tsx` 34~46행·98행, `marketTrendTable.tsx` 82~134행, `ui/table.tsx`(컨테이너 `relative w-full overflow-x-auto`)
- 문제 (관찰 4·5, 스크린샷 확인):
  1. **375px 순위표**: 시가총액 열이 오른쪽에서 잘린다(머리글 「시가총」, 값 `$5.03`까지). 열 폭 합 = 순위 48 + 변동 64 + 티커 128(`w-32`) + 시가총액 약 70 = 약 310px **(계산값)**인데 컨테이너가 약 307px라 가로 스크롤이 생긴다. 이 열이 화면의 핵심이다. 경계는 `w-32`와 `max-w-20`이 서로 맞지 않는 데서 온다. 종목명은 `max-w-20 truncate`라 `Microsoft Co...`로 잘린다.
  2. **1024px 순위표**: 컨테이너 약 650px로 `@3xl`(768px)에 못 미쳐 현재가·거래량·로고·종목명 열이 모두 사라진다. 지금 가격이 순위표에서 가장 궁금한 정보인데 너무 일찍 숨는다. 종목명은 `NVIDIA Corp...`, `Amazon.com...`으로 잘린다(티커 열 `w-32`에 갇힘).
  3. **375px 거래 동향**(관찰 5): 컨테이너 309px에 표 459px(스크롤폭). 티커 칸(sticky, 로고+이름 `max-w-24`)이 약 130px, 나머지 3열이 약 110px씩이다. 스크롤 가능한 영역이라는 단서(그림자·문구·포커스)가 없다. 머리글 `모멘텀 (12-1개월)`은 줄바꿈 없이 한 줄이라 열이 넓어진다. 스크롤 영역(`ui/table.tsx`의 안쪽 `div`)이 키보드 포커스를 받을 수 없다.
  4. 결정 지점: 거래 동향 표는 지금 「덜 중요한 열을 숨기거나, 숨길 열이 없으면 첫 열 sticky」 규칙(`research.md`, 2026-10-26)을 따르고 있다. 규칙은 유지하는 쪽이 새 패턴을 만들지 않는 길이다(결정 3에서 확인).
- 사용자 영향: 375px 사용자는 순위표에서 시가총액이 잘려 보이고, 거래 동향은 오른쪽 열이 있는지 모른다. 1024px 사용자는 현재가를 보려고 창을 넓혀야 한다.
- 개선안 (컨테이너 폭 기준 `@container`, 지금 방식 유지):
  - **순위표 열 가시성**: 기본(< `@xl` 36rem=576px) 순위·순위 변동·티커(+종목명 아래줄)·시가총액. `@xl` 이상 현재가를 더한다. `@3xl` 이상 로고·종목명 열·거래량을 더한다. 현재가·거래량 `TableHead`/`TableCell`의 `hidden @3xl:table-cell`을 현재가만 `hidden @xl:table-cell`로 바꾼다.
  - **티커 열 폭**: 머리글 `w-32`를 `@3xl:w-32`로 바꿔 좁을 때는 내용 폭에 맞춘다. 종목명 span `max-w-20`을 `max-w-20 @xl:max-w-40`으로 넓힌다(375px 합계 약 286px ≤ 307px, 1024px 합계 약 460px ≤ 650px **(계산값)**). 잘리는 이름에는 `title`을 붙인다(`<span title={shortName}>`).
  - **거래 동향 표(375px)**: 스크롤은 유지한다. (1) 티커 sticky 칸의 종목명을 `@xl` 미만에서 숨기고(`hidden @xl:block`, `max-w-24` 삭제) 머리글 `w-32`를 `@xl:w-32`로 바꿔 칸을 약 100px로 줄인다. (2) 머리글에 `whitespace-normal leading-tight`를 줘 `모멘텀 (12-1개월)`·`총 수익률 (2년)`을 두 줄로 나눈다. 스크롤폭은 약 390px로 줄어들 것으로 본다 **(계산값, 추정)**. (3) 표 바로 위, 같은 `@container` 안에 `p.text-xs.text-muted-foreground.@xl:hidden`: 「표를 옆으로 밀면 모멘텀·수익률을 볼 수 있습니다」. (4) 스크롤 영역을 `role="region"` + `tabIndex={0}` + `aria-label`(`거래 동향 표`) + 포커스 링(`focus-visible:ring-2 ring-ring`)으로 만든다(`research.md` 가로 캐러셀 규칙과 같다). 이를 위해 `ui/table.tsx`의 `Table`에 선택 prop `containerProps`를 더한다(없으면 지금과 같은 동작, 다른 사용처 영향 없음). 공용 컴포넌트 변경이라 결정 4에서 확인한다.
  - 순위표도 같은 방법으로 `role="region"`을 줄지는 스크롤이 생기지 않으므로 필요하지 않다. 단 375px 합계가 307px에 근접하므로 구현 뒤 `scrollWidth <= clientWidth`를 확인한다(확인 C1).
- 우선순위: 높음
- 구현 난이도: 스타일 변경 + 컴포넌트 구조 변경(공용 `table.tsx` prop)

### H-4. 숫자 표기가 `research.md` 규칙과 다름 — 우선순위 높음

> **반영(2026-11-02).** 현재가 `formatUsd`(`DollarSign` 제거), 거래 동향 `formatSignedPercent`+`directionOf`, 숫자 셀 `tabular-nums`. 거래량 머리글 단위는 8절 1이 미확인이라 바꾸지 않았다.

- 위치: `capSortedTable.tsx` 111~124행, `marketTrendTable.tsx` 28~62행, `treeMapChart.tsx` 67~99행
- 문제 (관찰 4):
  1. (코드 확인) 현재가는 `$` 아이콘(`DollarSign`)을 숫자 앞에 두고 `toLocaleString('en-US', ...)`만 쓴다. 화면(스크린샷 확인 1280px)에서는 `$ 344.63`처럼 떨어져 보이고, 스크린리더는 「344.63」만 읽는다. 규칙 `$1,234.50`(`formatUsd`)과 다르다.
  2. (코드 확인) 거래 동향의 `formatPercent`는 로컬 함수이고 `toFixed(2)` + `value > 0 ? '+'`다. 반올림해 0이 되는 음수는 `-0.00%`가 되고(빨강 배지), 1,000% 이상은 천 단위 구분이 없다(`+1234.50%`). 규칙은 `formatSignedPercent`(반올림해 0이면 무부호, `+1,234.50%`)이다.
  3. 거래량은 `formatWithCommas`(ko-KR 로케일)를 쓴다. 값은 같지만 다른 곳은 `en-US`로 고정한다. 단위(주)가 없다. 숫자 열에 `tabular-nums`가 없어 자릿수가 어긋난다.
  4. 트리맵 라벨·툴팁 표기는 H-2에서 다룬다.
- 사용자 영향: 같은 서비스 안에서 금액·퍼센트 모양이 화면마다 달라 신뢰가 떨어지고, 큰 수익률의 자리 구분이 없다.
- 개선안:
  - 현재가: `DollarSign` 아이콘과 import를 지우고 `formatUsd(item.regularMarketPrice)`를 쓴다. `text-right font-semibold tabular-nums`.
  - 거래 동향: 로컬 `formatPercent`를 지우고 `formatSignedPercent`를 쓴다. `ReturnBadge`의 방향 판정은 `directionOf(formatted)`로 한다(`up` 초록, `down` 빨강, `flat` `bg-muted text-muted-foreground`). `TurnoverBadge`는 `up`일 때만 파랑 `bg-blue-100 text-blue-700`, 그 밖은 `bg-muted text-muted-foreground`(지금 규칙 유지).
  - 거래량: 머리글 `거래량(주)`(단위는 확인 필요, 8절 1). 값은 지금처럼 `formatWithCommas`를 그대로 쓴다(로케일 차이로 출력이 달라지지 않는다). `tabular-nums`만 더한다.
  - 숫자 셀 전체 `tabular-nums`(시가총액·현재가·거래량·퍼센트 배지).
- 우선순위: 높음
- 구현 난이도: 스타일 변경 + 소규모 구조 변경

### M-1. 제목 구조·표 이름·아이콘 접근성 — 우선순위 중간

> **반영(2026-11-02).** 제목 목록은 브라우저에서 H1 시장 분석 → H2(sr) 시장 요약 → H3 ×3 → H2 ×3으로 확인했다. 두 표 `aria-labelledby`, 아이콘 `aria-hidden`, 🔥 → `Flame`.

- 위치: `index.tsx` 49~60행, `capSortedTable.tsx`·`marketTrendTable.tsx`·`usTreeMap.tsx`의 `CardTitle`, `hotCard.tsx` 24행
- 문제 (관찰 7, 코드 확인): `CardTitle`은 `div`다(`ui/card.tsx` 36행). 페이지의 제목은 H1 하나뿐이라 스크린리더 제목 탐색으로 섹션에 갈 수 없다. 표에 이름(`caption`/`aria-labelledby`)이 없다. HOT 카드의 🔥 이모지는 `aria-hidden`이 없어 「fire」로 읽히고 렌더링이 환경마다 다르다. `BarChart3`·`TrendingUp`·`Sparkles` 제목 아이콘에도 `aria-hidden`이 없다.
- 사용자 영향: 스크린리더·키보드 사용자는 긴 표(30행 × 2) 사이를 건너뛸 수 없다.
- 개선안:
  - `ui/card.tsx`는 바꾸지 않는다. `CardTitle` 안에 요소를 넣는다: 큰 섹션 3곳 `<CardTitle className="text-2xl"><h2>미국 시장 시가총액 순위</h2></CardTitle>`(프리플라이트가 제목의 글꼴 크기·굵기를 상속으로 되돌리므로 보이는 모양은 같다, **가설**: 브라우저에서 확인). 문구는 바꾸지 않는다(테스트가 `getByText`로 찾는다).
  - 요약 카드 3개: 그리드 바로 앞에 `h2.sr-only` 「시장 요약」을 두고(그리드에 `relative`), 카드 제목은 `<h3>`로 한다. HOT은 일별이 아니라 3개월 기준이라 「전일 대비 요약」 같은 이름은 쓰지 않는다. 제목 목록: H1 시장 분석 → H2(sr) 시장 요약 → H3 순위 상승 종목·순위 하락 종목·HOT 종목 → H2 시가총액 순위 → H2 거래 동향 → H2 대형주 변동.
  - 표 이름: `<Table aria-labelledby={headingId}>`(`useId`로 만든 id를 `h2`에 준다). `Table`이 props를 `<table>`에 펼치므로(코드 확인) 공용 변경이 필요 없다.
  - 아이콘 `aria-hidden`: 제목 아이콘 3개, 카드 헤더 아이콘.
  - 🔥를 지우고 lucide `Flame`(`size-4`, `text-muted-foreground`, `aria-hidden`)을 쓴다. 색을 새로 만들지 않는다.
- 우선순위: 중간 (구조는 쉽고 효과가 크므로 H-1과 같이 해도 좋다)
- 구현 난이도: 컴포넌트 구조 변경(작음)

### M-2. HOT 카드: 표기·설명 — 우선순위 중간

> **반영(2026-11-02).** 칩(`META +14.84%`, 파랑), 설명, 0개 문구, `h3`.

- 위치: `hotCard.tsx` 20~44행
- 문제 (관찰 3, 스크린샷 확인): 「META,ORCL」이 `text-2xl font-bold`로 쉼표 뒤 공백이 없고, 쉼표가 티커 `div` 안에 들어 있다. 다른 두 카드의 칩 표기와 모양이 다르다. 설명은 「최근 3개월 회전율 증가 상위 종목(최대 3개)」라 「회전율」이 무엇인지 모른다. 수치가 없어 "얼마나" 늘었는지 모른다. 0개면 `-`만 나온다. 툴팁 안의 `div`가 `span` 안에 있다(`CustomTooltip` 트리거 `span`, 마크업 유효성 **(추정)**).
- 사용자 영향: 카드 3개 중 하나만 모양이 달라 읽는 방식이 흔들리고, 용어의 뜻을 알 수 없다.
- 개선안:
  - 칩 `ul`/`li`(H-1 칩과 같은 클래스)로 `META` + 증가율 `+45.12%`(`formatSignedPercent`, `text-xs text-blue-700`, 거래 동향 표의 회전율 증가 색과 같다). 쉼표 없음.
  - 설명 `text-xs text-muted-foreground`: 「최근 3개월 평균 회전율이 1년 평균보다 많이 늘어난 종목 (최대 3개)」. 「회전율」 뜻은 거래 동향 표 설명(M-3)에서 쓴다.
  - 0개면 「회전율이 늘어난 종목이 없습니다」(`text-sm text-muted-foreground`).
  - 헤더 아이콘은 M-1의 `Flame`.
- 우선순위: 중간
- 구현 난이도: 컴포넌트 구조 변경(작음)

### M-3. 거래 동향 표: 설명 문구·「데이터 부족」 반복·정렬 — 우선순위 중간

> **반영(2026-11-02).** 소개·정의(`dl`), 세 값 모두 없으면 한 칸 병합(「가격 기록이 짧아 지표를 계산하지 못했습니다」), 정렬은 순위표와 같은 시가총액순(순위를 못 불러오면 알파벳순), 로고 `border-2` 제거. 티커 `mono` 배지 통일은 하지 않았다(L-1).

- 위치: `marketTrendTable.tsx` 19~26행, 72~80행, 97~98행
- 문제 (관찰 5):
  1. (코드 확인) 소개문 「현재 시가총액 상위 30개 종목의 지금까지 거래·가격 흐름을 요약한 참고 지표입니다」는 "지금까지"가 어느 기간인지 모호하다. 지표 정의는 회전율 변화·모멘텀만 있고 「총 수익률 (2년)」은 설명이 없다. 정의 글이 `text-xs` 한 덩어리다.
  2. (스크린샷 확인) SKHY·SPCX는 세 칸 모두 「데이터 부족」 배지로 같은 말이 3번 나온다. 왜 부족한지 알려 주지 않는다.
  3. (코드 확인) 정렬이 티커 알파벳순이다(`localeCompare`). 위 순위표(시가총액순)와 순서가 달라 같은 종목을 두 번 찾아야 한다. 표 정렬 기능은 없다.
  4. (코드 확인) 티커 표기가 순위표(`mono` 윤곽 배지)와 다르다(일반 글자). 로고에 `border-2`(순위표 로고는 `border`).
- 사용자 영향: 지표 뜻을 모르고 표를 읽거나, 데이터 부족이 오류인지 정상인지 모른다.
- 개선안:
  - 소개: 「현재 시가총액 상위 {N}개 종목의 거래·가격 지표입니다. 투자 판단의 참고용입니다.」(`text-sm text-muted-foreground`). 아래 정의는 `ul`(`text-sm text-muted-foreground`, `list-disc pl-5` 또는 `space-y-1` 글머리 없이 `dl`):
    - 회전율 변화: 최근 3개월 평균 회전율을 1년 평균과 비교한 변화율. +이면 거래가 이전보다 활발해졌다는 뜻입니다.
    - 모멘텀 (12-1개월): 최근 1개월을 뺀 12개월 수익률.
    - 총 수익률 (2년): 2년간 가격 수익률(배당 포함 여부는 확인 필요, 8절 2).
  - 세 값이 모두 `null`이면 `colSpan={3}` 한 칸에 `InsufficientBadge` 하나와 `text-xs text-muted-foreground`로 「가격 기록이 짧아 지표를 계산하지 못했습니다」를 쓴다(이유 문구는 확인 필요, 8절 3). 일부만 `null`이면 지금처럼 칸마다 배지.
  - 정렬은 8절 4(데이터 정책)에서 정한다. 추천: 시가총액순.
- 우선순위: 중간
- 구현 난이도: 컴포넌트 구조 변경(작음) + 정렬은 데이터 확인 필요

### M-4. 순위표의 20위 점선·요약 카드·부제 — 우선순위 중간

> **반영(2026-11-02).** 스켈레톤 높이만 바꿨다. 점선은 사용자 결정으로 그대로 두고, 부제는 바꾸지 않았다.

- 위치: `capSortedTable.tsx` 56행, `index.tsx` 49~60행
- 문제:
  1. (코드 확인) 20번째 행 아래에 `border-dashed border-b-red-500` 점선이 있다. 설명이 어디에도 없다. 빨강은 이 서비스에서 하락·오류의 의미다. 선이 무슨 경계인지 사용자가 알 수 없다. 이유는 코드·문서에서 찾지 못했다(`index === 19`, 8절 5).
  2. (코드 확인) 부제 「2026.10.30(금) 미국 장 마감 기준 · 2026.10.29(목) 대비」는 문장이 이어 쓰기라 어색하지만 정보는 맞다. 비교 기준이 없으면 「대비」가 빠진다.
  3. (스크린샷 확인) 헤더·카드·표가 같은 `rounded-xl` 카드 모양이라 일관된다. 로딩 스켈레톤 높이(`h-96`)는 실제 표 높이(약 1,700px)와 크게 달라 레이아웃이 밀린다.
- 개선안:
  - 점선은 설명이 있으면 유지하고(예: 「상위 20위」), 없으면 지운다. 유지할 경우 색을 `border-b-red-500` 대신 `border-border`로 바꿔 하락 의미와 섞이지 않게 하고, 행 아래에 접근 가능한 설명(`sr-only` 행 또는 머리글 설명)을 둔다. 결정은 사용자(8절 5).
  - 부제: 「미국 장 마감 2026.10.30(금) · 전 거래일(2026.10.29) 대비」 같은 문구 개선은 낮음. 지금 문구를 유지해도 좋다.
  - 스켈레톤 높이를 표 쪽 `h-96` → `h-[40rem]`(순위)·`h-[32rem]`(거래 동향)로 키운다. 행 수가 30이라 정확히 맞출 필요는 없다.
- 우선순위: 중간
- 구현 난이도: 스타일 변경

### L-1. 그 외 낮음

- 순위표 `rounded-md border`가 카드 안에서 다시 테두리를 한 겹 더한다(스크린샷 확인). 거래 동향과 같으므로 통일된 상태. 바꾸지 않는다.
- 로고 테두리가 두 표에서 다르다(`border` vs `border-2`). 거래 동향의 `border-2`를 지워 `border`로 맞춘다.
- 거래 동향 티커 셀의 글자 모양(일반)과 순위표(`mono` 배지) 통일. 사용자 결정(M-3 정렬과 함께).
- 탭 제목 「시장 분석 | Portfolio Visualizer」는 정상, 콘솔 오류 없음(관찰 8).
- 순위가 0행일 때(`stockRankings.length === 0`) 표 본문이 비어 있다. 「표시할 종목이 없습니다」 한 줄 행(`colSpan`)을 둔다(서비스가 0행을 주는 경우는 확인하지 못했다).

## 3. 상태별 화면

| 영역 | 로딩 | 빈 | 오류 | 부분 데이터 |
|---|---|---|---|---|
| 부제 | 「기준 거래일을 불러오는 중입니다」(지금) | 「기준 거래일을 확인할 수 없습니다」(지금) | 같은 문구(지금) | 비교 기준 없음이면 「대비」 생략(지금) |
| 순위 상승/하락 카드 | `SectionLoading min-h-36`(지금) | 「순위가 오른/내린 종목이 없습니다」(새) | 위쪽 `SectionError` 한 번(지금) | 이전 스냅샷 없음: 「비교할 이전 데이터가 없습니다」(지금, 테스트가 3곳을 찾는다) |
| HOT 카드 | `SectionLoading min-h-36`(지금) | 「회전율이 늘어난 종목이 없습니다」(새) | `SectionError`(지금) | 회전율 null 종목은 제외(지금) |
| 시가총액 순위 | `SectionLoading h-[40rem]`(크기만 바꿈) | 「표시할 종목이 없습니다」(낮음) | 위 카드 자리의 오류로 대신(지금, 표는 숨김) | 이전 스냅샷 없음: 변동 열 비움(지금), 신규 종목은 「신규」(새) |
| 거래 동향 | `SectionLoading h-[32rem]` | (해당 없음) | `SectionError`(지금) | 일부 null: 칸마다 「데이터 부족」, 모두 null: 한 칸 병합(새) |
| 대형주 변동 | `SectionLoading h-[37.5rem]`(새, 지금은 자리 없음) | 이전 데이터 없음 문구(지금) | 순위 오류면 숨김(지금) | 비교 가능한 종목이 적으면 「N개 중 M개 표시」(새) |

## 4. 예시 표 (테스트로 옮길 입력 → 기대 출력)

| 대상 | 입력 | 기대 출력 |
|---|---|---|
| 카드 제목 | `RaiseCard` | 「순위 상승 종목」, 설명 「시가총액 순위가 전 거래일보다 오른 종목」 |
| 칩 | AAPL `change: 1` | 텍스트 `AAPL +1`, sr-only 「순위 1계단 상승」 |
| 칩 | NVDA `change: -2` | `NVDA -2`, 「순위 2계단 하락」 |
| 카드 0개 | `change > 0` 없음 | 「순위가 오른 종목이 없습니다」, 개수 숨김 |
| 순위 변동 | `change: 0, isNew: true` | 「신규」 |
| 순위 변동 | `change: 0, isNew: false` | 「—」, sr-only 「순위 변동 없음」 |
| 현재가 | `344.634` | `$344.63` |
| 현재가 | `1234.5` | `$1,234.50` |
| 시가총액 | `5030000000000` | `$5.03T` |
| 거래 동향 | `258.751` | `+258.75%`(초록) |
| 거래 동향 | `1234.5` | `+1,234.50%`(초록) |
| 거래 동향 | `-0.004` | `0.00%`(`bg-muted`, 무부호) |
| 거래 동향 | `null` 3개 | 한 칸 병합, 「데이터 부족」 1개 |
| 트리맵 색 | pct `5.01` / `5.00` / `0.004` / `-2.5` / `-5.01` | green-700 / green-400 / 보합 gray-500 / red-400 / red-700 |
| 트리맵 라벨 | share `0.05` / `0.02` / `0.01` | `[AAPL, -1.23%]` / `[KO]` / 빈 라벨 |
| 트리맵 툴팁 | AAPL, 가격 `1234.5`, 변동 `-1.234`, 시총 `3.88e12` | `$1,234.50`, `-1.23%`(빨강), `$3.88T` |
| 제목 목록 | 접근성 트리 | H1 시장 분석 → H2(sr) 시장 요약 → H3 ×3 → H2 ×3 |

## 5. 검증 체크리스트

각 항목은 (a) 완료 기준 (b) 확인 방법 (c) 통과 조건이다.

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| A1 | 카드 제목·설명 문구 | `grep -rn "상승 종목\|하락 종목" src/components/market` | 「순위 상승 종목」「순위 하락 종목」만 있고 단독 「상승 종목」 제목이 없다 |
| A2 | 가격 아이콘을 순위에 쓰지 않음 | `grep -n "TrendingUp\|TrendingDown" rankChangeCard.tsx capSortedTable.tsx` | 0건. `ChevronsUp/Down`(카드)·`ChevronUp/Down`(배지) 사용 |
| A3 | 순위 변동 머리글·sr-only | 접근성 트리(브라우저) / 테스트 `getByRole('columnheader', { name: '순위 변동' })` | 머리글이 있고 배지에 「순위 N계단」 텍스트가 있다 |
| A4 | 신규 배지 | 테스트: `isNew: true` | 「신규」가 보이고 「—」이 없다 |
| A5 | 푸터·0개 | `grep -rn "전체 .*개 중" src/components/market` | 0건. 0개일 때 문구 확인(테스트) |
| A6 | 칩이 눌리는 것처럼 보이지 않음 | `grep -n "cursor-pointer\|hover:bg-foreground" cardTicker.tsx` | 0건. Tab 키로 칩에 포커스하면 종목명 툴팁이 열린다 |
| B1 | 트리맵 설명문 | 브라우저 | 제목 아래 「타일 크기는 시가총액…」이 보인다 |
| B2 | 7단계 글자 대비 | 계산 스크립트(상대 휘도): 타일색 × 글자색 7쌍 | 모두 4.5:1 이상. 결과를 구현 보고에 적는다 |
| B3 | 작은 타일 잘림 없음 | 1024px·375px 스크린샷 | 라벨이 잘리거나 세로로 누운 타일이 0개. 라벨 없는 타일은 툴팁이 뜬다 |
| B4 | 범례 | 브라우저 | 7칸, 각 칸에 글자. 색만으로 구분하지 않는다. `style={{` 0건 |
| B5 | 툴팁 형식 | 호버 | `$1,234.50`·`-1.23%`·시가총액, `rounded-lg`, 그림자 없음, 0.00%는 회색 |
| B6 | 접근성 설명 | 접근성 트리 | 차트에 설명(상승·하락·보합 개수 포함)이 있다 |
| B7 | 로딩 자리·간격 | 네트워크 지연으로 새로고침 | 트리맵 스켈레톤이 있고 카드 사이 간격이 32px로 같다 |
| B8 | 하드코딩 색 제거 | `grep -n "#[0-9A-Fa-f]\{6\}\|#fff" usTreeMap.tsx treeMapChart.tsx` | 0건(색은 `twColor`/`readCssColor`) |
| C1 | 375px 순위표 | devtools: 표 컨테이너 | `scrollWidth <= clientWidth`, 시가총액 열 전체 보임 |
| C2 | 1024px 순위표 | 브라우저 | 현재가 열이 보이고 종목명이 140~160px까지 읽힌다 |
| C3 | 375px 거래 동향 | 브라우저 | 힌트 문구 표시, 스크롤 영역 Tab 포커스·←/→ 이동, 티커 열 sticky 유지 |
| D1 | 현재가 표기 | `grep -n "DollarSign" capSortedTable.tsx` / 예시 표 | 0건, `$344.63` |
| D2 | 퍼센트 표기 | `grep -rn "toFixed" src/components/market src/components/chart/treeMapChart.tsx` | 0건 |
| D3 | `-0.00%` 없음 | 테스트 예시 표 | `-0.004` → `0.00%` 회색 |
| E1 | 제목 구조 | 접근성 트리 | 4절 마지막 행과 같다 |
| E2 | 표 이름 | 접근성 트리 | 두 표에 이름이 있다 |
| E3 | 이모지·아이콘 | `grep -rn "🔥" src/components/market` | 0건, `Flame`에 `aria-hidden` |
| E4 | 20위 점선 | 사용자 결정 후 | 설명이 있거나 선이 없다. `border-b-red-500` 0건 |
| G1 | 규칙 검사 | `pnpm check`, `node scripts/design-check.mjs --all` | 통과 |
| G2 | 기존 테스트 문구 | `-index.test.tsx` | 「미국 시장 시가총액 순위」「거래 동향」「비교할 이전 데이터가 없습니다」(3곳)·`img` 「트리맵」 그대로 통과(바꾸면 테스트를 함께 고친다) |
| G3 | 1280px 회귀 | 브라우저 | 로고·종목명·현재가·거래량 열이 모두 보이고 오른쪽 열이 잘리지 않는다 |
| G4 | `ui/table.tsx` 회귀 | `grep -rn "<Table" src` 사용처 | 다른 화면 표 모양이 변하지 않는다(`containerProps` 없으면 동작이 같다) |

## 6. implementer에게 넘길 작업 목록 (파일 단위, 서로 겹치지 않음)

| 묶음 | 파일 | 내용 | 관련 항목 |
|---|---|---|---|
| A. 요약 카드 | `raiseCard.tsx`, `lowerCard.tsx`, `cardTicker.tsx` | 제목·설명·아이콘·칩(변동 폭)·0개 문구, `CardTitle` 안 `h3` | H-1, M-1 |
| B. HOT 카드 | `hotCard.tsx` | 칩, 증가율, 설명, `Flame`, `h3` | M-2, M-1 |
| C. 순위표 | `capSortedTable.tsx` | 변동 머리글·배지·신규, 열 가시성(`@xl`/`@3xl`), 폭, 현재가 `formatUsd`, `tabular-nums`, `aria-labelledby`, `h2`, 20위 점선(결정 후) | H-1, H-3, H-4, M-1, M-4 |
| D. 거래 동향 | `marketTrendTable.tsx` | `formatSignedPercent`·`directionOf`, 모두 null 병합, 소개·정의 문구, 좁은 폭 처리·힌트·`region`, 로고 `border`, `h2`, `aria-labelledby` | H-3, H-4, M-1, M-3 |
| E. 트리맵 | `usTreeMap.tsx`, `treeMapChart.tsx`, `src/lib/resource.ts`, 신규 `src/components/market/marketTreeMapModel.ts`(+test) | 7단계 색·글자색·라벨 규칙·툴팁 형식·범례·설명·접근성 설명·hex 제거, `twColor` 키 6개 추가 | H-2, H-4 |
| F. 라우트 | `src/routes/_authenticated/market/index.tsx` | sr-only `h2`, 트리맵 카드를 `space-y-8` 안으로, 트리맵 로딩 스켈레톤, 스켈레톤 높이 | H-2, M-1, M-4 |
| G. 공용 표 | `src/components/ui/table.tsx` | `containerProps` 선택 prop(결정 4) | H-3 |
| H. (결정 1의 안 B만) 등락률 계산 | 신규 `src/components/market/marketChangeModel.ts`(+test), `capSortedTable.tsx`(C와 같은 사람) | 현재가·전일가에서 등락률 계산을 트리맵과 공유 | H-1 |

순서 제안: G(공용 prop) → E의 `resource.ts`·모델 → (A, B, C, D, E, F 병렬). 같은 파일을 두 묶음이 건드리지 않는다(C와 H는 같은 구현자).

디자인 규칙 검사(`node scripts/design-check.mjs --all`) 주의: `bg-white`·`text-gray-*` 같은 무채색 하드코딩과 `style={{}}`는 막힌다. 범례 견본은 Tailwind 클래스(`bg-green-700` 등 의미색)로, 차트 색은 `twColor`/`readCssColor`로 쓴다. 트리맵 툴팁 문자열 HTML의 클래스는 검사 대상이 아니지만 `style="..."`은 쓰지 않는다.

## 7. 사용자 결정이 필요한 지점

> **결정(2026-11-02, 사용자).** 1 → 안 B. 2 → 안 B로 갈음(순위표 등락률 열, 트리맵 아래 「표로 보기」는 두지 않음). 3 → (a) 스크롤 유지 + 힌트·포커스. 4 → `containerProps` 추가. 8절 4 → 거래 동향을 시가총액순으로. 8절 5 → 20위 점선은 사용자가 개인 용도로 쓰는 기능이라 그대로 둔다(M-4 점선 개선안과 체크리스트 E4는 적용하지 않음).

1. **「상승/하락」 이름 (H-1)**
   - 안 A(추천): 「순위 상승 종목」「순위 하락 종목」으로 바꾸고 설명 한 줄, 아이콘·칩 정리. 가장 작은 변경으로 혼동이 사라진다.
   - 안 B: A + 순위표에 「등락률」(전 거래일 대비 가격 변동) 열을 더한다. 트리맵과 같은 값을 표에서도 볼 수 있고, 트리맵의 대체 표 역할을 겸한다(결정 2). 단점: 열 하나가 늘어 `@xl` 이상에서만 보인다. 375px에서는 보이지 않는다.
   - 안 C: 카드를 가격 등락 기준(상승·하락 상위 종목)으로 바꾼다. 사용자가 원래 기대하는 의미에 가깝지만 데이터 정의가 바뀐다(8절 6).
2. **트리맵의 대체 표**: 안 B를 고르면 순위표 등락률 열로 갈음한다. 안 A를 고르면 Home과 같은 「표로 보기」(`details`, 티커·시가총액·등락률 3열)를 트리맵 아래에 더한다(추천은 B).
3. **거래 동향 표의 모바일 구성**: (a, 추천) 지금 결정(열 숨김, sticky 첫 열, 가로 스크롤) 유지 + 힌트·포커스. (b) 375px에서 행을 카드형(`dl`)으로 바꿔 가로 스크롤을 없앤다. (b)는 가장 읽기 쉽지만 2026-10-26 결정과 다르고 구현이 크다.
4. **공용 `ui/table.tsx`에 `containerProps` prop 추가**: 필요 없으면 스크롤 영역의 키보드 포커스(C3)는 못 한다. 다른 화면 동작은 바뀌지 않는다(선택 prop).

## 8. 확인이 필요한 사항 (디자이너가 결정할 수 없음)

1. 거래량의 단위(주 단위인지)와 `regularMarketVolume`이 전일 종가 기준인지 장중 값인지(가격 수집 시각, `docs/research.md` 「시장 분석 데이터」). 머리글 「거래량(주)」은 확인 뒤에 쓴다.
2. (해결) `marketTrendMetrics.ts`가 `adjclose`(수정 종가)로 계산한다. 정의문은 「수정 종가(배당·분할 반영) 기준 2년 수익률」.
3. (해결) 첫 가격이 기간 시작보다 10일 넘게 늦으면 `null`이다(`marketTrendMetrics.ts` `covers`). 문구 「가격 기록이 짧아…」가 맞다.
4. (해결, 7절 결정) 시가총액순. 화면에서 순위 데이터의 순서로 정렬한다.
5. (해결, 7절 결정) 사용자가 개인 용도로 쓰는 표시라 그대로 둔다.
6. 안 C(카드를 가격 등락 기준으로)를 고르면 상승·하락 종목을 어떤 범위(상위 30개 전체? 상위 N개?)에서 몇 개 보일지, 가격 등락 계산(현재가 vs 전일 스냅샷 `regularMarketPrice`)을 서비스로 옮길지.
7. 트리맵의 등락률은 두 스냅샷의 `regularMarketPrice` 차이로 계산한다(클라이언트에서). 수집 시각이 장 마감이 아니면 값이 장중 값일 수 있다 — 가격 수집 중단(2026-10-24~11-02) 뒤 재적재된 데이터 기준일과 어긋나는지 확인이 필요하다 **(추정)**.
8. designer.md 요약이 낡음: 요약은 Card `rounded-lg`라고 적었지만 코드와 `decisions.md`(2026-10-21 M-3)는 카드 `rounded-xl` + 카드 안 요소 `rounded-lg` 두 단계다. 이 명세는 코드·정본을 따랐다.

## 9. 추가 제안 (범위 밖, 짧게)

- 트리맵 모바일 구성: 375px에서 상위 15개만 그리고 나머지는 표에서 보게 하면 읽기 쉬워진다(데이터·옵션 변경).
- `treeMapChart.tsx` 툴팁이 `meta.shortName`을 HTML 문자열에 이스케이프 없이 넣는다. 종목명에 `<`·`&`가 있으면 깨지거나(DB 값이라 위험은 낮다) 삽입될 수 있다. 이스케이프를 권한다.
- 순위표·거래 동향 표에 열 정렬(클릭)을 더하는 안. 기능 정책이라 별도 논의.
