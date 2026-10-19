# Home (`/`) 디자인 명세

- 대상: `src/routes/_authenticated/index.tsx` (`Home`) 와 하위 `src/components/home/*`, 레이아웃 `src/routes/_authenticated.tsx` + `src/components/gnb.tsx`
- 근거: 메인 세션이 개발 서버(게스트)에서 관찰해 글로 전달한 내용(800x600 / 375x812) + 코드 대조. 명세 작성자는 브라우저와 스크린샷을 직접 보지 않았으므로, 코드로만 추정한 부분은 **(추정)** 으로 표시한다.
- 기준 체계: `docs/research.md` 「스타일 시스템」 (Tailwind v4 + shadcn 토큰, Pretendard, Card `rounded-lg`, Button `rounded-full`, 차트 light, 무채색 하드코딩·`style={{}}`는 `scripts/design-check.mjs`가 차단). 새 토큰·라이브러리는 만들지 않고, 필요한 경우 "제안"으로만 적는다.
- 색 규칙 현황: 코드상 **초록=상승 / 빨강(`text-destructive`)=하락**(미국식). 문서에 명시된 곳이 없다 → 확인 필요 사항 1번.

## 1. 요약 (가장 중요한 문제 3개)

1. **모바일(375px)에서 화면이 사실상 사용 불가.** 사이드바가 `w-64` 고정으로 항상 펼쳐지고 `main`에 약 119px만 남는다. (`_authenticated.tsx`, `gnb.tsx`)
2. **"시장 현황" 숫자가 무엇을 뜻하는지 알 수 없고 틀렸을 가능성이 있다.** 통화 표기가 제각각이고, 변동이 금액뿐이며 기준일이 없다. 또 코드상 표시 가격이 "전일 종가"이고 변동 부호가 뒤집혀 있을 가능성이 있다 **(추정)**. (`trendList.tsx`)
3. **"벤치마크 비교" 차트를 믿고 읽기 어렵다.** 8개 선이 모두 같은 실선이고 비슷한 색이며, 빨강/초록이 "상승/하락 의미색"과 충돌한다. '성장 중심형'의 -70%는 프리셋 비중 합이 0.95였던 데이터 오류였고 정정했다(H-3 문제 10). (`benchmarkCharts.tsx`)

## 2. 문제 목록

### H-1. 모바일에서 사이드바가 화면을 점령 — 우선순위 높음

- 위치: 인증 영역 공통 레이아웃. `src/routes/_authenticated.tsx` (`RouteComponent`: `flex h-screen` + `main.flex-1.overflow-y-auto`), `src/components/gnb.tsx` (`Gnb`: `useState(true)` 로 항상 펼침, `w-64`/`w-16`)
- 문제: 반응형 분기가 없다. 375px에서 `w-64`(256px) 사이드바 + main 약 119px. `PageContainer`의 `p-4`까지 빼면 콘텐츠 폭이 거의 없어 카드 제목이 한두 글자씩 줄바꿈된다("게으/른 포/트폴/리오"). `main`에 `min-w-0`도 없어 내부 `scrollWidth`가 278px로 넘친다. (관찰 8, 코드 확인)
- 사용자 영향: 모바일 사용자는 포트폴리오 목록·차트를 읽을 수 없다. 영향이 Home만이 아니라 `_authenticated` 하위 전 화면이다.
- 개선안:
  - `Gnb` 초기 상태: `md`(768px) 미만에서는 **접힌 상태(`w-16`)가 기본**. 가장 단순한 방안은 `isOpen` 초기값을 뷰포트 기준으로 정하는 것(로직 변경 소량, 아래 확인 사항 2).
  - 대안(권장): `md` 미만에서는 사이드바를 숨기고 상단 `h-14` 바(햄버거 + 로고)를 두며, 메뉴는 오버레이로 연다. 오버레이 스크림은 `ui/dialog.tsx`의 기존 패턴을 따른다(새 무채색 하드코딩 금지).
  - `main`에 `min-w-0` 추가. 이것만으로도 `flex-1` 자식이 내용 때문에 넘치는 것을 막는다.
  - 접힌 사이드바(`w-16`=64px) 기준 375px에서 main ≈ 311px, `PageContainer` `p-4` 적용 시 콘텐츠 279px. 이 폭에서 아래 항목(H-3의 목록 줄바꿈 등)을 점검한다.
  - 사이드바 토글 버튼·로그아웃 버튼에 `aria-label`("사이드바 접기/펼치기", "로그아웃") 추가. 현재 아이콘만 있어 스크린리더에서 이름이 없다.
  - 메인 스크롤이 `main` 내부라 모바일 브라우저 주소창 접힘이 동작하지 않고, `h-screen`은 모바일에서 주소창에 가려질 수 있다 → `h-dvh` 사용 제안.
- 구현 난이도: 컴포넌트 구조 변경 (대안 채택 시). 최소안은 스타일 + 초기값 변경.
- 반영: 권장안(상단 바 + 오버레이)으로 `gnb.tsx`·`_authenticated.tsx`에 적용. 브라우저에서 375px(main 375px, 가로 넘침 없음, 드로어 열림·메뉴 이동 시 닫힘)과 1280px(사이드바 256px, 상단 바 숨김)을 확인했다. 위 「문제」의 코드 설명은 적용 전 상태다.

### H-2. 시장 현황 카드의 숫자 표기·의미·방향 — 우선순위 높음

- 위치: Home 「시장 현황」. `src/components/home/trendList.tsx` (`TrendList`, `getChangeColor`)
- 문제:
  1. 통화 표기 불일치: `709.43 $`(뒤, 띄어쓰기) vs `+7.82$`(뒤, 붙임) vs `-0.01$`. 내 포트폴리오(`portfolioList.tsx`)는 `1,234.00 $` (뒤, 띄어쓰기, 천 단위 있음). 화면 전체가 `$`를 **뒤에** 쓰는 한국식 혼용이고 이 서비스의 기준 통화 표기로 정해진 규칙이 없다.
  2. 변동이 **금액만** 있고 % 가 없다. 가격이 다른 종목끼리 변동 크기를 비교할 수 없다. 기준 기간(전일 대비인지)도 없다. 툴팁에 "가장 가까운 미국 시장 마감 후 가격입니다."만 있고 날짜가 없다.
  3. **(추정) 값·부호 오류 가능성**: 정렬 `sort((pre, post) => differenceInDays(post.date, pre.date))`는 최신 날짜가 앞(`prices[0]`=최신)으로 온다. 그런데 화면은 가격으로 `prices[1]`(이전 날)을 쓰고, 변동을 `prices[1] - prices[0]`(이전 - 최신)으로 계산한다. 이 해석이 맞다면 **표시 가격은 하루 묵은 값이고 상승/하락 부호가 반대**다. 실제 데이터로 확인이 필요하다(확인 사항 3).
  4. 하락 분기(`else`)는 `getChangeColor`를 쓰지 않고 `text-destructive`를 하드코딩하며, 변동 0일 때도 `text-destructive`(빨강)로 표시된다(`-0.01$` 같은 미미한 값과 0.00 구분 불가).
  5. `text-green-600`(#16a34a) on `bg-card`(흰색) 대비비 약 3.3:1 **(계산값)**, 18px/500 weight는 WCAG "큰 글자"(24px 또는 18.66px bold) 기준에 못 미쳐 AA(4.5:1) 미달. `--destructive`(#e23b4a)도 흰 배경에서 약 4.2:1 **(계산값)** 로 소폭 미달.
  6. 색+부호는 있으나 화살표 같은 보조 단서가 없다. `+`/`-`는 있어 "색만으로 전달"은 아니다(부분 충족).
  7. `trend.prices[1].adj_close` 에 옵셔널 체이닝이 없다(`prices[1]?.adj_close?.toFixed`만 위에 있다). 데이터가 1건 이하이면 런타임 오류로 Home 전체가 깨진다 **(추정, 코드 근거)** — 로직 수정 필요 시 implementer가 판단.
- 사용자 영향: 가격이 최신인지, 변동이 무엇 대비인지, 올랐는지 내렸는지를 잘못 이해할 수 있다. 핵심 서비스가 숫자 신뢰성이다.
- 개선안 (카드 레이아웃 `w-[320px]` 유지):
  - 금액 표기 규칙을 **`$709.43`**(기호 앞, 붙임, 천 단위 쉼표, 소수 2자리)로 통일. 음수는 **`-$0.01`**(부호가 기호 앞). 포트폴리오 평가액도 동일 규칙으로 맞춘다(`portfolioList.tsx`의 `{...} $` 포함). 공용 포매터 하나로 해결: `src/lib/utils.ts`에 `formatUsd`, `formatSignedPercent` 추가를 제안(신규 파일 아님, 기존 `formatWithCommas` 옆).
  - 카드 우측 변동을 2줄로: 1줄 `▲ +1.12%`(굵게, `text-lg font-medium`), 2줄 `+$7.82`(`text-sm`). 하락은 `▼ -0.01%`, 보합은 `– 0.00%`(`text-muted-foreground`). 화살표는 lucide `ArrowUp`/`ArrowDown`/`Minus`(`size-4`).
  - 카드 상단 또는 섹션 제목 옆에 기준을 명시: 제목 `시장 현황` + 부제 `text-sm text-muted-foreground` "전일 종가 대비 · 2026-10-17 (미국 시장 마감 기준)". 날짜는 데이터에서 가져온다(데이터 필요).
  - 텍스트 색은 대비 확보를 위해 상승 `text-green-700`(#15803d, 약 5:1 **계산값**). 하락은 현 토큰 `text-destructive` 유지하되 대비 4.5:1 미달이므로 더 어두운 destructive 텍스트 토큰 필요 시 **제안**(확인 사항 4).
  - 3개 분기 중복 제거: `getChangeColor` 한 곳으로 통일(스타일 수준).
  - 툴팁은 `cursor-help`만 있어 키보드 접근 불가 가능성 **(추정, CustomTooltip 미확인)**. 가격 라벨 옆에 `info` 아이콘을 두거나 부제로 올려 툴팁 의존도를 줄인다.
- 구현 난이도: 데이터·로직 변경 필요(부호/가격 선택, 날짜 노출) + 컴포넌트 구조 변경(2줄 카드). 표기·색만 바꾸면 스타일만 변경.

### H-3. 벤치마크 비교 차트의 가독성과 신뢰성 — 우선순위 높음

- 위치: Home 「벤치마크 비교」. `src/components/home/benchmarkCharts.tsx` (`BenchmarkCharts` 옵션), `src/components/chart/lineChart.tsx` (`LineChart` 기본 옵션), 관련 데이터 `src/lib/data/portfolioPreset.ts`, `src/lib/hooks/useMonthlySeries.ts`, `src/lib/resource.ts`(`twColor`)
- 문제:
  1. **계열 구분 어려움**: 8개 계열(VTI, QQQ + 프리셋 6개)이 모두 `width: 2` 실선, 색은 `red, blue, green, purple, orange, indigo, pink, teal` 순서. 보라·남색·파랑, 초록·청록이 비슷하다. 벤치마크와 사용자 포트폴리오(프리셋)의 구분이 없다. 색약 사용자에게는 구분 불가.
  2. **의미색 충돌**: 첫 계열 VTI가 빨강, 3펀드가 초록이다. 이 서비스는 초록=상승, 빨강=하락인데, 빨간 선이 오르고 있는 모순.
  3. **범례가 2줄로 줄바꿈**(8개)되고 선 위 값과 연결되지 않는다. 범례 클릭 토글 안내 없음.
  4. 툴바(`toolbar.show: true`, 줌·패닝·홈·메뉴 5개 아이콘)가 항상 노출되어 첫 화면에서 정보 대비 시각 잡음이 크고, 터치 환경에서 오조작 위험. 줌은 월별 36개 점 차트에서 가치가 낮다.
  5. **0% 기준선 없음**, y축 `100.00%`처럼 소수 둘(눈금은 정수 퍼센트면 충분), 툴팁 값은 부호 없는 `12.34%`(`+`/`-` 없음), 정렬 없음(8줄이 계열 순서대로).
  6. **기간·가정 설명 없음**: 제목이 "벤치마크 비교"뿐. 최근 3년인지, 월별인지, 초기 금액·리밸런싱 가정이 무엇인지 화면에 없다. 기준 통화는 %라 USD 표기는 불필요하나, 프리셋은 `initialAmount: 1000000`(단위 미표기) 기준이므로 가정을 적어야 한다.
  7. **오류·빈 상태**: 오류 시 `<p>error</p>`(원문 노출). 로딩은 스피너인데 `LineChart`의 지연 로딩 폴백은 "차트 로딩 중..."(`animate-pulse bg-muted h-64`)으로 서로 다르며, 포트폴리오 시리즈(`useMonthlySeries`)는 벤치마크보다 늦게 그려져 선이 뒤늦게 추가된다 **(추정)**.
  8. **차트 높이 불일치**: 옵션 `chart.height: 400`, 컨테이너 `h-80`(320px), 스피너 영역 `p-12`. 로딩↔완료 전환 시 레이아웃이 튄다 **(추정)**. 모바일에서 8개 범례+축 제목이 높이를 소모한다.
  9. **대체 텍스트·표 없음**: 차트에 `aria-label`/요약 텍스트/표 보기 없음.
  10. **데이터 이상(디자인 범위 밖)**: '성장 중심형' 비중 합이 0.95(TLT 0.05)였고, `rebalancePortfolioForChart`는 남는 비중을 현금으로 유지하지 않아 매월 5%가 사라졌다. 사용자가 실수로 확인해 TLT를 0.1로 정정했고, 정정 후 브라우저에서 선이 0%에서 시작해 약 +72%로 끝나는 것을 확인했다(이전 약 -70%). 남은 문제: VTI·QQQ 벤치마크 선이 25-01 무렵부터 시작한다. `benchmark_data`의 24년 데이터 누락으로 보이며 확인이 필요하다(확인 사항 5). 추가로 `useMonthlySeries.ts`의 `forEach` 내부 `return`(리밸런싱 월 가격 결측 시)은 해당 월을 결과에서 빼서 이후 `result[idx - 1]` 인덱스가 어긋날 수 있다 **(추정)**.
- 사용자 영향: 사용자가 가장 먼저 보는 비교 차트에서 "성장형이 3년간 -70%"라는 잘못된 결론을 얻을 수 있다. 계열 식별이 어려워 어떤 선이 무엇인지 범례와 눈으로 반복 대조해야 한다.
- 개선안 (기존 `twColor` 팔레트·ApexCharts 옵션 범위 안에서):
  - **벤치마크 2개는 점선 + 무채색**: VTI·QQQ `stroke.dashArray: [6, 4]`(해당 인덱스만), 색은 `foreground`와 `gray-500`(`twColor`에 이미 존재). 프리셋 6개는 실선. 벤치마크는 `width: 2`, 포트폴리오 `width: 2` 유지(굵기 변화는 불필요).
  - **프리셋 6개 색 재배정**(의미색 red/green 배제, 인접 색상 회피): 기존 `twColor` 중 `blue-600`, `orange-500`, `purple-500`, `teal-500`, `pink-500`을 쓰고(`yellow-500`은 흰 배경 대비 부족, `indigo-500`은 blue·purple과 인접해 제외), 6번째 계열은 색 대신 **선 스타일(긴 점선 `dashArray: 12`)**로 구분한다. 6색 이상은 색만으로 구분이 어려우므로 **기본 표시를 일부 계열로 제한**하는 안도 가능(제품 결정, 확인 사항 6). 새 색 토큰이 필요하면 제안만 한다.
  - 툴바 `toolbar.show: false`(또는 `zoom.enabled: false`). 줌이 필요한 화면(백테스트 상세)은 개별 옵션으로 유지. `LineChart`의 기본값 `show: true`는 건드리지 않고 Home 옵션에서만 덮어쓴다.
  - y축: `labels.formatter`를 `${value.toFixed(0)}%`로, 0% 기준선 `annotations.yaxis: [{ y: 0, borderColor: <grid와 같은 muted 톤>, strokeDashArray: 0 }]`.
  - 툴팁(`custom`): 값을 `+12.34%` / `-12.34%`(부호 포함, 소수 2자리, 음수는 하이픈-마이너스), 값 내림차순 정렬, 벤치마크 항목에 "(벤치마크)" 접미. 날짜 `yyyy-MM`은 유지하되 축 라벨(`yy-MM`)과 같은 월 단위임을 명시. 색 점은 현재 방식 유지.
  - 범례: 위쪽(`legend.position: 'top'`, `horizontalAlign: 'left'`), 모바일에서는 `fontSize: '12px'`. 제목 아래 부제(`text-sm text-muted-foreground`): "최근 3년 · 월별 누적 수익률 · 점선은 시장 벤치마크, 실선은 추천 포트폴리오(월 1회 리밸런싱 가정)". 가정 문구는 실제 설정 확인 후 확정(확인 사항 7).
  - 상태: 로딩은 차트 영역과 같은 높이(`h-80`)의 `bg-muted animate-pulse rounded-lg` 스켈레톤 하나로 통일(스피너 `p-12` 박스 제거). 오류는 `PortfolioList` 오류 블록과 같은 카드 형식(`border-destructive/20`, 제목 "차트 데이터를 불러올 수 없습니다" + 다시 시도 `Button size="sm" variant="outline"`). 빈 상태 "표시할 벤치마크 데이터가 없습니다".
  - 높이: `chart.height`를 옵션에서 지우고 컨테이너 높이 `h-80 md:h-96` 한 곳에서만 지정.
  - 접근성: 차트 래퍼에 `role="img"` + `aria-label="최근 3년 누적 수익률 비교 차트. 기간 말 기준 3펀드 포트폴리오 +71%, ..."`, 아래에 "표로 보기" `Collapsible`(`ui/collapsible.tsx` 있음) — 계열명 / 최종 누적 수익률 / 최대 낙폭(데이터 가능 시). 표는 모바일에서 가로 스크롤 없이 2~3열.
  - **데이터 확인은 디자이너 범위 밖** — 벤치마크 시작 시점(확인 사항 5).
- 구현 난이도: 스타일만 변경(색·툴바·축 포맷) / 컴포넌트 구조 변경(표 보기·상태 블록) / 데이터·로직 변경 필요(프리셋 비중, 날짜·최종 수익률 노출).

### H-4. 첫 화면의 정보 위계와 히어로 카드 — 우선순위 높음

- 위치: `src/components/home/portfolioList.tsx`(`PortfolioList`의 마지막 분기), `src/routes/_authenticated/index.tsx`, `src/components/home/titleComponent.tsx`
- 문제:
  1. 관찰한 "히어로 카드"는 별도 컴포넌트가 아니라 **"내 포트폴리오가 0개일 때의 빈 상태"**(`portfolios.length === 0` 분기)다. 포트폴리오가 있으면 이 자리에 목록이 나오고 **"포트폴리오 만들기" 버튼이 Home에서 사라진다**.
  2. 빈 상태 문구가 일반론("과거 데이터를 기반으로...")이며 첫 화면 최상단에 큰 카드(약 160px)를 차지해 정작 사용자가 볼 정보인 추천/시장 현황이 폴드 아래로 밀린다. 800x600에서 첫 화면에 추천 목록이 4개만 보인다.
  3. 로딩 중에는 `p-12` 스피너 박스가 들어갔다가 결과로 교체되어 레이아웃이 크게 이동한다. 관찰 2의 "카드가 비고 백틱만 보임"은 CSR 하이드레이션 중 `isLoading`/`session` 값 전환 때 생긴 것으로 **(추정)**, 개별 원인 파일은 단정하지 못했다. `@font-face`는 `src/styles.css`에서 `font-display: swap`이므로 폰트 차단(block)으로 글자가 숨는 경우는 아니다. 티커 위치의 단일 문자는 하이드레이션 구간의 일시 상태일 가능성이 남는다(확인 사항 8).
  4. 게스트 안내("사용 정보는 24시간 이후 자동 삭제됩니다.")는 `text-sm text-muted-foreground`의 작은 회색 글씨라 놓치기 쉬운데 **데이터가 삭제된다는 중요한 정보**다. 위치는 제목 바로 아래라 적절하나 강조가 약하다.
  5. 제목 `h1`은 `안녕하세요`뿐이며 게스트 배지가 `h1` 옆에 있다. 로그인 사용자의 이름 이후 맥락(예: 오늘 날짜)은 없다(낮음).
- 사용자 영향: 처음 온 사용자는 "무엇을 해야 하는지"(포트폴리오 만들기)를 한 번 보지만, 기존 사용자는 Home에서 만들기 진입점이 사라진다. 게스트가 저장한 포트폴리오가 하루 뒤 사라진다는 사실을 놓칠 수 있다.
- 개선안:
  - 주요 CTA를 **상태와 무관하게 항상 제목 줄 오른쪽**에 `Button size="default"`(`h-12`, `rounded-full`) "포트폴리오 만들기"로 배치(모바일은 제목 아래 `w-full`). 빈 상태 카드는 CTA를 중복하지 말고 높이를 줄인다(`p-6`, 문구 1줄, 버튼 제거 또는 보조 링크). 구조는 `Home`에서 `TitleComponent` 옆에 두는 형태 제안.
  - 빈 상태 문구 제안: 제목 "아직 만든 포트폴리오가 없어요", 본문 "아래 추천 포트폴리오로 시작하거나, 직접 종목과 비중을 정해 과거 성과를 확인해 보세요." (CTA는 위 버튼).
  - 게스트 안내를 `Alert` 형태(새 컴포넌트가 없으면 `bg-muted rounded-lg px-4 py-3 text-sm text-foreground` + lucide `Info size-4`)로 올려 `text-foreground` 대비 확보. 문구: "게스트 계정입니다. 저장한 포트폴리오는 24시간 뒤 자동 삭제됩니다." (현재 문구의 "사용 정보"는 모호).
  - 로딩 스켈레톤: `PortfolioList` 로딩 블록 높이를 빈 상태 카드와 비슷하게(`min-h-[160px]`) 맞춰 CLS를 줄인다.
- 구현 난이도: 컴포넌트 구조 변경.

### H-5. 위험도 배지 5단계를 구분할 수 없음 — 우선순위 높음

- 위치: 「추천 포트폴리오」. `src/components/home/portfolioPresets.tsx` (`Badge variant` 분기), `src/components/ui/badge.tsx`, `src/interface/enum/riskType.ts`
- 문제: 5단계를 3개 variant로 접는다 — `VERY_LOW`/`LOW`=`secondary`, `MEDIUM`=`outline`, `HIGH`/`VERY_HIGH`=`destructive`(둘 다 동일 모양). 따라서 '안전'과 '매우 안전', '위험'과 '매우 위험'이 시각적으로 같다. 관찰 5와 일치(코드 확인). 또 `destructive`(빨강)는 하락·오류 의미색과 같아 "위험 등급"이 "오류"처럼 읽힌다. 배지는 `text-xs`, 높이 `h-5`.
- 사용자 영향: 위험도가 이 목록의 핵심 선택 기준인데 5단계가 3단계로 보인다.
- 개선안:
  - 배지 텍스트 앞에 **5칸 막대(●●●○○)**를 둔다: 라벨 "위험도 3/5 보통"이 아닌 간결안 — `<span>` 5개 `size-1.5 rounded-full`, 채움은 `bg-foreground`, 비움은 `bg-border`(둘 다 기존 토큰, 색 비의존). 라벨 텍스트는 그대로 유지하고 `aria-label="위험도 5단계 중 4단계, 위험"` 추가. 배지 variant는 `secondary` 하나로 통일하거나, 상단 2단계만 `destructive/10` 배경 유지.
  - 의미색 충돌을 피하려면 `destructive` 사용을 제거하는 쪽을 권장(제품 결정, 확인 사항 9).
- 구현 난이도: 컴포넌트 구조 변경 (작음).

### M-1. 추천 포트폴리오 항목의 티커 표기·터치 영역·모바일 줄바꿈 — 우선순위 중간

- 위치: `portfolioPresets.tsx`, `portfolioList.tsx` (티커 `[ VTI ]`)
- 문제: 티커를 `[ VTI ]` 문자열로 표시한다. 대괄호는 장식이며 스크린리더가 "대괄호"를 읽을 수 있다. `CardTicker`(`components/market/cardTicker.tsx`)처럼 칩 스타일이 이미 시스템에 있다. 비중이 보이지 않는다(3펀드: 60/30/10 등 데이터는 `preset.assets[].weight`에 있음). 행 전체가 클릭 가능한 것이 아니라 우측 `size-10` 화살표 버튼만 클릭된다(터치 영역은 충분하나 행을 눌러도 반응이 없다). 툴팁은 마우스 호버 전제 **(추정)**. 화살표 `aria-label`이 모든 행에서 동일("포트폴리오 분석 시작")해 목록에서 구별되지 않는다. 티커 로딩 중에는 각 티커 자리에 `CustomSpinner`가 뜨는데 스피너에 크기가 지정돼 있지 않아 0×0으로 보일 수 있다 **(추정, `CustomSpinner`에 크기 클래스가 없음)** — 관찰 2의 "티커 자리 백틱" 순간과 관련될 수 있다.
- 개선안:
  - 칩: `rounded-full border border-border px-2 py-0.5 text-xs text-foreground`(`CardTicker`와 동일 계열), 안에 `VTI 60%` 형식(비중이 있을 때). 툴팁은 유지하되 모바일에서는 불필요하므로 숨겨도 된다.
  - 화살표 버튼 `aria-label`을 `` `${preset.name} 백테스트 시작` `` 으로. 행 전체를 `Link`/버튼 영역으로 만드는 것은 구조 변경이므로 선택.
  - 로딩 중 티커 자리는 스피너 대신 `h-5 w-12 rounded-full bg-muted animate-pulse` 스켈레톤.
  - 설명 `text-xs`(12px)는 모바일에서 작다 → `text-sm`.
- 구현 난이도: 스타일만 변경 ~ 컴포넌트 구조 변경.

### M-2. 시장 현황 캐러셀: 이중 조작과 보이는 스크롤바 — 우선순위 중간

- 위치: `trendList.tsx`, `src/lib/hooks/useHorizontalScroll.ts`, `src/styles.css`
- 문제: 가로 스크롤 컨테이너에 `scrollbar-hide` 클래스를 쓰지만 **`src/` 어디에도 이 유틸리티가 정의돼 있지 않다**(검색 결과 사용처 1곳뿐, 정의 없음. Tailwind v4 기본 제공 아님). 그래서 네이티브 스크롤바가 보이고, 이전/다음 버튼과 이중 조작이 된다(관찰 1과 일치). 또 `handleWheel`이 세로 휠을 `preventDefault()`하여 가로 이동으로 바꾼다 → 마우스가 캐러셀 위에 있으면 **페이지 세로 스크롤이 막힌다**. **(추정, 코드 근거 — 실제 동작 미확인)** 카드는 `w-[320px]` 고정이라 모바일 폭(279px)보다 넓다. 이전/다음 버튼에 `aria-label`이 없다. 포커스 가능한 요소가 없어 키보드로 스크롤할 수 없다.
- 개선안:
  - 스크롤바 숨김은 `styles.css`에 `@utility scrollbar-hide { scrollbar-width: none; &::-webkit-scrollbar { display: none; } }` 형태로 **정의**(새 토큰이 아니라 누락된 유틸리티 보완이며 `.css`는 `design-check` 대상 아님). 단, 스크롤바를 숨기면 버튼+스와이프 가능성을 알려야 하므로 버튼은 유지.
  - 버튼을 제목과 같은 줄 오른쪽(`justify-between`)으로 이동해 세로 공간 절약. `aria-label="이전 종목"`/`"다음 종목"`.
  - 카드 폭 `w-[280px] sm:w-[320px]`. 컨테이너에 `tabIndex={0}`, `role="region"`, `aria-label="시장 현황 종목 목록"`, 포커스 링 `focus-visible:ring-2 ring-ring`.
  - 세로 휠 가로 변환은 제거하거나 `Shift+휠`일 때만 동작(로직 변경, 확인 사항 10).
  - 오류는 `<p>{trendsError.message}</p>` 원문 노출 → `PortfolioList`의 오류 블록 형식으로 통일.
  - 로딩 스피너 박스(`p-12`) 대신 카드 크기의 스켈레톤 3장.
- 구현 난이도: 스타일만 변경(스크롤바) ~ 데이터·로직 변경(휠 처리).

### M-3. 내 포트폴리오 목록의 표기 일관성 — 우선순위 중간

- 위치: `portfolioList.tsx`
- 문제: 평가액 `1,234.00 $`(기호 뒤), 제목 링크가 `underline text-lg`(밑줄 링크, 다른 목록의 링크 스타일과 다름), `{n}개의 자산` 텍스트에 `text-sm`만 있고 색 지정이 없다. 오류 상태에서만 `text-destructive` 박스를 쓰는 등 같은 화면의 카드 스타일이 `rounded-xl`(`p-6`)과 `rounded-lg`(`p-12`)로 섞여 있다. research의 기준은 Card `rounded-lg`인데 Home의 카드 컨테이너가 `rounded-xl`(index.tsx, portfolioList, portfolioPresets)이다. 평가액이 **무엇의 평가액인지**(초기 투자금 대비 최종 금액?) 라벨이 없고 수익률(%)이 없다. 사용자가 가장 먼저 봐야 할 "누적 수익률·최대 낙폭"이 목록에 없다.
- 개선안: 평가액에 라벨 "최종 평가액", 옆에 수익률 `+12.34%`(데이터 `portfolio.metrics`에 있는지 확인 필요, 확인 사항 11). 금액은 H-2 표기 규칙(`$1,234.00`). 링크는 `font-medium text-foreground hover:underline`. Home 카드 컨테이너는 `Card` 컴포넌트(`ui/card.tsx`) 또는 `rounded-lg` 중 하나로 통일(확인 사항 12: rounded-xl이 의도인지).
- 구현 난이도: 스타일만 변경 + 데이터 필요(수익률).

### M-4. 문서 메타·개발 도구 — 우선순위 중간

- 위치: `src/routes/__root.tsx`
- 문제: 탭 제목이 `TanStack Start Starter`(관찰 6, 코드 확인), `<html lang="en">`(한국어 콘텐츠인데 `en`이라 스크린리더 발음·번역 제안에 영향). `TanStackDevtools`가 조건 없이 렌더된다(관찰 7). 프로덕션 번들에서 자동 제외되는지는 `@tanstack/react-devtools` 동작이라 **확인 필요**(AGENT.md: 외부 시스템은 추측 금지) — 확인 사항 13.
- 개선안: title `Portfolio Visualizer`(필요하면 라우트별 `head`에 `홈 | Portfolio Visualizer`), `lang="ko"`. 개발 도구는 `import.meta.env.DEV`일 때만 렌더하는 방식을 제안.
- 구현 난이도: 스타일만 변경 수준(메타) / 데이터·로직 변경(개발 도구 분기).

### L-1. 그 외 낮음

- 로딩 시 `p-12` 스피너 박스가 3곳(`PortfolioList`, `TrendList`, `BenchmarkCharts`)에 복제되어 있고 `LineChart` 폴백은 별도 텍스트다. 공용 스켈레톤으로 통일(DRY). 낮음.
- `CustomSpinner`에 크기 기본값이 없다(`size-*` 미지정). 부모가 크기를 주지 않으면 보이지 않는다. 기본 `size-6` 제안. 낮음.
- 사이드바 활성 항목 표시가 색 대비(`bg-sidebar-accent`)와 좌측 2px 막대. 키보드 포커스 링이 사이드바(검정 배경)에서 보이는지 확인 필요 **(추정, 미확인)**. 낮음.

## 3. implementer에게 넘길 작업 목록 (파일 단위, 서로 겹치지 않음)

| 묶음 | 파일 | 내용 | 관련 항목 |
|---|---|---|---|
| A. 레이아웃 | `src/routes/_authenticated.tsx`, `src/components/gnb.tsx` | 모바일 사이드바 접힘/오버레이, `main min-w-0`, `h-dvh`, 버튼 `aria-label` | H-1 |
| B. 시장 현황 | `src/components/home/trendList.tsx`, `src/styles.css`(`scrollbar-hide` 정의만) | 숫자 표기·변동 %·화살표·기준일, 색 단일화, 캐러셀 접근성·상태 | H-2, M-2 |
| C. 벤치마크 차트 | `src/components/home/benchmarkCharts.tsx` | 색·점선·툴바·축·툴팁·범례·상태·표 보기·`aria-label` | H-3 |
| D. 상단/빈 상태 | `src/routes/_authenticated/index.tsx`, `src/components/home/titleComponent.tsx`, `src/components/home/portfolioList.tsx` | CTA 항상 노출, 게스트 안내 강조, 빈 상태 문구, 금액 표기·라벨·카드 모서리 통일 | H-4, M-3 |
| E. 추천 포트폴리오 | `src/components/home/portfolioPresets.tsx` | 위험도 5단계 표현, 티커 칩, `aria-label`, 스켈레톤 | H-5, M-1 |
| F. 공용 포매터 | `src/lib/utils.ts` | `formatUsd`, `formatSignedPercent` 추가(B·D가 사용; 먼저 머지) | H-2, M-3 |
| G. 메타 | `src/routes/__root.tsx` | title, `lang="ko"`, 개발 도구 DEV 한정 | M-4 |
| H. 데이터(디자이너 범위 밖, 확인 후) | `src/lib/hooks/useMonthlySeries.ts` | `forEach` 내 `return` 점검 | H-3-10 |

순서 제안: F → (A, B, C, D, E, G 병렬) . H는 확인 후 별도.

디자인 규칙 검사(`node scripts/design-check.mjs --all`) 주의: 새 스타일에서 `text-gray-*`·`bg-white` 같은 무채색 하드코딩, `style={{}}` 금지. 차트 툴팁 문자열 HTML의 `style="..."`는 검사 대상이 아니다. 차트 색(`#...`)은 `twColor` 또는 `getComputedStyle` 사용.

## 4. 확인이 필요한 사항 (디자이너가 결정할 수 없음)

1. 상승/하락 색 규칙을 **미국식(초록=상승, 빨강=하락)**으로 확정할지, 한국식(빨강=상승)으로 할지. 현재 코드는 미국식이지만 문서화되지 않았다(`research.md` 「스타일 시스템」에 한 줄 추가 제안).
2. 모바일에서 사이드바를 "기본 접힘"으로 할지 "상단 바 + 오버레이 메뉴"로 할지. 사용자가 H-1 수정을 요청해 권장안(후자)으로 구현했으나, 방식 자체를 사용자가 명시적으로 고른 것은 아니다.
3. `useGetTrends` 데이터에서 `prices[0]`/`prices[1]` 중 어느 쪽이 최신인지, 그리고 시장 현황의 변동이 전일 대비가 맞는지 (H-2의 부호 오류 가능성은 추정).
4. 흰 배경에서 AA를 만족하는 어두운 destructive 텍스트용 토큰을 새로 둘지 (현재 `--destructive` #e23b4a ≈ 4.2:1, 계산값). 새 토큰이라 제안만 한다.
5. VTI·QQQ 벤치마크가 25-01 무렵부터 시작하는 것이 데이터 누락인지 확인.
6. 차트 기본 표시 계열을 8개 전부로 할지, 일부(예: 벤치마크 2 + 선택 3)로 시작할지.
7. 벤치마크 차트의 가정(조회 기간 3년, 초기금액 1,000,000 USD 여부, 프리셋별 리밸런싱 vs 월 1회 통일). 현재 `useMonthlySeries`는 인자로 받은 `rebalanceFrequency`(MONTHLY)를 쓰고 프리셋별 값은 `createPortfolioAssetPackage`에만 넘기고 있어 의도가 불명확하다.
8. 관찰 2의 첫 화면 빈 카드·백틱의 원인 (브라우저에서 재현 필요). `font-display`는 `swap`으로 확인되어 폰트 차단은 원인에서 제외된다.
9. 위험도 표시에서 의미색 `destructive`를 계속 쓸지.
10. 시장 현황 캐러셀에서 세로 휠의 가로 변환을 없애도 되는지.
11. 내 포트폴리오 목록에 수익률·최대 낙폭을 노출할 수 있는지(`portfolio.metrics`에 값이 있는지).
12. Home 카드 컨테이너가 `rounded-xl`인 것이 의도인지(`research.md`는 Card `rounded-lg`).
13. `TanStackDevtools`가 프로덕션 빌드에서 자동 제외되는지(미확인).

## 5. 추가 제안 (범위 밖, 짧게)

- 다른 화면(`/backtesting`, `/portfolio`, `/market`)에도 같은 금액·퍼센트 포매터와 반응형 레이아웃(H-1)이 영향을 준다. 각 화면 점검은 별도 요청 시 진행.
- `useMonthlySeries.ts`의 `console.log('filteredData', ...)`는 렌더마다 대용량 출력을 남긴다(개발 편의 코드로 보임, 정리 제안).
