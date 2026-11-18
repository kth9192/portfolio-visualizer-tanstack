# Home (`/`) 디자인 명세

- 대상: `src/routes/_authenticated/index.tsx` (`Home`) 와 하위 `src/components/home/*`, 레이아웃 `src/routes/_authenticated.tsx` + `src/components/gnb.tsx`
- 근거: 메인 세션이 개발 서버(게스트)에서 관찰해 글로 전달한 내용(800x600 / 375x812) + 코드 대조. 명세 작성자는 브라우저와 스크린샷을 직접 보지 않았으므로, 코드로만 추정한 부분은 **(추정)** 으로 표시한다.
- 기준 체계: `docs/research.md` 「스타일 시스템」 (Tailwind v4 + shadcn 토큰, Pretendard, Card `rounded-lg`, Button `rounded-full`, 차트 light, 무채색 하드코딩·`style={{}}`는 `scripts/design-check.mjs`가 차단). 새 토큰·라이브러리는 만들지 않고, 필요한 경우 "제안"으로만 적는다.
- 색 규칙: **초록=상승 / 빨강=하락**(미국식)으로 확정. 정본은 `research.md` 「스타일 시스템」.

## 1. 요약 (가장 중요한 문제 3개)

1. **모바일(375px)에서 화면이 사실상 사용 불가.** 사이드바가 `w-64` 고정으로 항상 펼쳐지고 `main`에 약 119px만 남는다. (`_authenticated.tsx`, `gnb.tsx`)
2. **"시장 현황" 숫자가 무엇을 뜻하는지 알 수 없고 틀렸을 가능성이 있다.** 통화 표기가 제각각이고, 변동이 금액뿐이며 기준일이 없었다. 또 최신 수정 종가 대신 그 전 거래일 값을 보여 주고 변동 부호가 뒤집혀 있었다. 모두 반영했다(H-2). (`trendList.tsx`)
3. **"벤치마크 비교" 차트를 믿고 읽기 어려웠다.** 8개 선이 모두 같은 실선·비슷한 색이었고 빨강/초록이 의미색과 충돌했으며, 툴팁이 다른 달 값을 섞어 보였다. 반영했다(H-3). 벤치마크 시작 시점·가격 기준은 `plan.md`로 넘겼다. (`benchmarkCharts.tsx`)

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
  1. (반영됨) 통화 표기 불일치: `709.43 $`(뒤, 띄어쓰기) vs `+7.82$`(뒤, 붙임) vs `-0.01$`였고, 내 포트폴리오 평가액은 `toLocaleString('ko-KR')` 때문에 끝자리 0이 빠졌다. 규칙을 `$701.61` / `+$7.82` / `-$0.01` / `$0.00`으로 확정했다(`research.md` 「스타일 시스템」).
  2. (반영됨) 변동이 금액만 있고 %가 없었고, 기준 기간·날짜도 없었다.
  3. **값·부호 오류(확인 후 정정)**: `getETFTrend` 응답은 종목마다 마감된 최근 두 거래일(관찰 시 2026-10-16, 10-15)을 주고, 정렬 후 최신이 `prices[0]`이다. 화면은 `prices[1]`을 현재가로, `prices[1] - prices[0]`을 변동으로 써서 그 전 거래일 값과 반대 부호를 보여 줬다(예: VOO 709.43 / +7.82 → 실제 701.61 / -7.82). 최신 수정 종가와 `최신 - 전일` 변동으로 정정했고, 부제로 기준일을 표시한다.
  4. (정정됨) 상승·하락·보합 색을 `getChangeColor` 하나로 정해 변동 0은 `text-muted-foreground`로 표시한다.
  5. (반영됨) `text-green-600`(약 3.3:1)과 `--destructive`(약 4.2:1)가 흰 배경에서 AA(4.5:1) 미달이었다(계산값).
  6. (반영됨) 화살표 같은 보조 단서가 없었다.
  7. (정정됨) 데이터가 1건 이하인 종목은 가격·변동을 `-`로 표시해 런타임 오류를 막는다.
  8. (반영됨) 툴팁 트리거가 `tabIndex` 없는 `span`이라 키보드로 열 수 없었다. 가격·변동은 수정 종가(`adj_close`)인데 "종가"라고 적혀 있었다.
- 사용자 영향: 가격이 최신인지, 변동이 무엇 대비인지, 올랐는지 내렸는지를 잘못 이해할 수 있다. 핵심 서비스가 숫자 신뢰성이다.
- 반영 (2026-10-19~20, 결정 `decisions.md` [승인 1]·[승인 2], 명세 `docs/design-review/h-2/04-designer.md`):
  - `src/lib/utils.ts`에 `formatUsd`·`formatSignedUsd`·`formatSignedPercent`를 추가했고, 예시 표는 `utils.test.ts`가 고정한다. `formatWithCommas`는 바꾸지 않았다. 평가액(`portfolioList.tsx`)에도 `formatUsd`를 쓴다.
  - 변동은 2줄(1줄 %, 2줄 금액)이다. 아이콘은 lucide `ArrowUp`/`ArrowDown`/`Minus`(`size-4`, `aria-hidden`)이고 방향 낱말은 `sr-only`다. 방향·색은 표시된 % 문자열로 정하므로, 반올림해 `0.00%`면 보합이다. 전일 0이면 % `-`, 방향 중립.
  - 색: 상승 `text-green-700`(5.02:1, hover 4.56:1), 하락 `text-red-700`(6.47:1 / 5.88:1), 보합 `text-muted-foreground`(계산값). 새 토큰 없음.
  - 부제: `YYYY-MM-DD 수정 종가 · 전일 대비` / `배당·분할을 반영해 조정한 가격 · 미국 시장 마감 기준`. 기준일은 모든 종목 최신 날짜 중 가장 늦은 날짜다.
  - 툴팁을 없앴다. 종목 이름은 줄바꿈으로 다 보이고, 가격 설명은 부제에 있다. `CustomTooltip`은 바꾸지 않았다.
  - 종목 기준일이 다르면 카드에 `MM-DD 기준`, 직전 거래일이 아니면(달력 4일 초과) `MM-DD 대비`와 헤더 부제를 붙인다. 실데이터에서는 아직 재현되지 않았다(코드 경로로 확인).
  - 확인: `pnpm check` 통과, 800px 브라우저에서 2줄·넘침 없음, gpt-reviewer 교차 검토(`06-review.md`). 375px는 M-2에서 확인했다(카드 280px, 제목 줄·카드 넘침 0, 페이지 가로 넘침 0).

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
  10. **데이터 이상(디자인 범위 밖)**: '성장 중심형' 비중 합이 0.95였던 문제는 정정했다(커밋 6acd45c). 남은 문제: VTI·QQQ 선이 25-02부터 시작하고, 벤치마크는 자기 첫 달을, 프리셋은 공통 첫 달을 0%로 잡아 출발점이 다르다. 벤치마크는 `close`, 프리셋은 `adj_close`로 계산한다. 셋 다 plan으로 넘겼고 2026-10-22에 해결했다. 배치 결함을 고쳐 다시 적재한 뒤 벤치마크도 월말 `adj_close` 기준이 됐고, VTI·QQQ가 포트폴리오와 같은 2023-10부터 그려진다(`done.md` 「lib 정리·데이터 결함 수정」).
- 사용자 영향: 사용자가 가장 먼저 보는 비교 차트에서 "성장형이 3년간 -70%"라는 잘못된 결론을 얻을 수 있다. 계열 식별이 어려워 어떤 선이 무엇인지 범례와 눈으로 반복 대조해야 한다.
- 반영 (2026-10-20, 결정 `decisions.md` 2026-10-20, 명세 `docs/design-review/h-3/02-designer.md`):
  - 계열: 벤치마크는 무채색 점선(VTI `--foreground` `dashArray 6`, QQQ `gray-500` `2`. 2026-11-02 사용자 결정으로 색은 VTI `blue-900`·QQQ `fuchsia-500`으로 바꿨고 점선 모양은 그대로, `decisions.md`), 포트폴리오는 색 실선(`sky-600`, `orange-600`, `cyan-700`, `purple-700`, `amber-700`, `pink-700`; `twColor`에 6키 추가). red/green 없음. 색은 키(티커·프리셋 id)로 매핑한다. 처음에는 VTI, QQQ, 3펀드, 100% 주식형, 은퇴자 안전형 5개를 보이고 나머지는 범례로 켠다(색약 시뮬레이션상 8색 구분 불가, 계산값).
  - 기본 숨김은 `series[].hidden`이 아니라 `chart.events.mounted`의 `hideSeries`로 적용한다. `hidden`은 범례만 흐리게 하고 선은 그렸다(apexcharts 5.11, 브라우저 확인, 원인 미상). options와 series는 같은 의존성으로 함께 바뀌어야 숨김이 유지된다(코드 주석).
  - 툴바·줌 끔, 직선 보간, x축 `yyyy-MM`(UTC), y축 `+50%`/`0%`, 0% 기준선(`--muted-foreground`). 범례 위쪽 왼쪽, 벤치마크에 `(벤치마크)`, 640px 미만 12px.
  - 툴팁: 호버한 월로 값을 찾는다(이전에는 계열 길이가 다르면 다른 달 값이 섞였다). 부호, 값 내림차순, 값 없음 `-` 맨 아래, 숨긴 계열 제외, 값 글자 `text-foreground`, 선 모양 견본, `rounded-lg`.
  - 부제 2줄(기간 `YYYY-MM ~ YYYY-MM`·월별 누적(수정 종가, 배당 재투자 기준)·첫 달 0%, 점선/실선과 전략별 리밸런싱·수수료 미반영 가정), 차트 아래 알림(빈 계열, 포트폴리오 로딩, 시작 달 다름).
  - 상태: 로딩 스켈레톤·오류 카드(`다시 시도`)·빈 카드가 차트와 같은 높이(`h-96 md:h-[28rem]`, 이곳에서만 지정). `role="img"` 래퍼 대신 `chart.accessibility.description`. 「표로 보기」 3열(계열 / 시작 달 / 최종 누적 수익률).
  - 순수 함수는 `benchmarkChartModel.ts`(테스트 30개), 표는 `benchmarkReturnTable.tsx`.
  - 확인: `pnpm check` 통과, 800px·375px 브라우저 확인, gpt-reviewer 재검토 통과(GPT 교차 검토는 codex 연결 실패로 누락, `docs/design-review/h-3/04-review.md`). 오류 상태·Tab 포커스·`<title>` 네이티브 툴팁은 브라우저 미확인.
- 구현 난이도: 스타일만 변경(색·툴바·축 포맷) / 컴포넌트 구조 변경(표 보기·상태 블록) / 데이터·로직 변경 필요(프리셋 비중, 날짜·최종 수익률 노출).

### H-4. 첫 화면의 정보 위계와 히어로 카드 — 우선순위 높음

- 위치: `src/components/home/portfolioList.tsx`(`PortfolioList`의 마지막 분기), `src/routes/_authenticated/index.tsx`, `src/components/home/titleComponent.tsx`
- 문제:
  1. 관찰한 "히어로 카드"는 별도 컴포넌트가 아니라 **"내 포트폴리오가 0개일 때의 빈 상태"**(`portfolios.length === 0` 분기)다. 포트폴리오가 있으면 이 자리에 목록이 나오고 **"포트폴리오 만들기" 버튼이 Home에서 사라진다**.
  2. 빈 상태 문구가 일반론("과거 데이터를 기반으로...")이며 첫 화면 최상단에 큰 카드(약 160px)를 차지해 정작 사용자가 볼 정보인 추천/시장 현황이 폴드 아래로 밀린다. 800x600에서 첫 화면에 추천 목록이 4개만 보인다.
  3. (반영됨) 로딩 중에 `p-12` 스피너 박스가 들어갔다가 결과로 바뀌어 레이아웃이 이동했다. 관찰 2의 "빈 카드"는 크기 클래스가 없는 4×4px 스피너만 든 101px 박스였다. 서버 렌더 첫 프레임에서 구현 전·후를 측정해 확인했다(`docs/design-review/h-4/summary.md` 재현 기록).
  4. (반영됨) 게스트 안내가 작은 회색 글씨였고, "자동 삭제"라는 내용 자체가 사실이 아니었다(삭제 함수 호출처 0). 실제로는 로그아웃하거나 쿠키를 지우면 같은 계정으로 다시 들어갈 수 없다.
  5. 제목 `h1`은 `안녕하세요`뿐이며 게스트 배지가 `h1` 옆에 있다. 로그인 사용자의 이름 이후 맥락(예: 오늘 날짜)은 없다(낮음).
- 사용자 영향: 처음 온 사용자는 "무엇을 해야 하는지"(포트폴리오 만들기)를 한 번 보지만, 기존 사용자는 Home에서 만들기 진입점이 사라진다. 게스트가 저장한 포트폴리오가 하루 뒤 사라진다는 사실을 놓칠 수 있다.
- 반영 (2026-10-20, 결정 `decisions.md` 2026-10-20, 명세 `docs/design-review/h-4/02-designer.md`):
  - CTA "포트폴리오 만들기"를 `TitleComponent` 제목 줄에 항상 둔다. md 이상에서는 오른쪽, 모바일에서는 제목 아래 `w-full`이다. `Button asChild` + `Link to="/backtesting"`, default `h-12`, `no-underline`, `focus-visible:ring-ring`을 쓴다. 빈 상태 카드에는 버튼이 없다.
  - 내 포트폴리오 카드는 4상태 모두 h2 "내 포트폴리오"와 같은 바깥 틀(`rounded-xl p-6`)을 쓴다.
    - 빈 상태: 한 문단 "아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접 만들어 보세요."
    - 로딩: `role="status"` `h-10` 막대. 스피너 박스는 쓰지 않는다.
    - 오류: H-3 형식(원문 비노출, `다시 시도`).
  - 게스트 안내는 `role="note"` 상자(`bg-muted rounded-lg px-4 py-3 text-sm text-foreground` + `Info`)이고, 문구는 사실에 맞췄다. "게스트 계정입니다. 로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다." 로그인 화면 문구도 같이 고쳤다. 24시간 자동 삭제는 구현돼 있지 않다(`research.md` 「인증」).
  - 게스트 판정 코드(이름 문자열)는 바꾸지 않았다(2026-10-22 `isGuest` 필드로 전환, `done.md` 「lib 정리·데이터 결함 수정」).
  - 확인:
    - `pnpm check` 통과.
    - 800px·375px 브라우저: CTA 48px, 안내 64px, 빈 상태 카드 125px, 넘침 0.
    - 로딩 카드: 서버 렌더 첫 프레임 마크업을 측정해 125px(빈 상태와 차이 0).
    - gpt-reviewer 재검토 통과(GPT 포함, `docs/design-review/h-4/04-review.md`).
    - 로딩·확인 사항 8은 네트워크 지연 대신 서버 렌더 첫 프레임으로 측정했다. 실제 지연 환경에서 프레임별로 관찰하지는 않았다.
- 구현 난이도: 컴포넌트 구조 변경.

### H-5. 위험도 배지 5단계를 구분할 수 없음 — 우선순위 높음

- 위치: 「추천 포트폴리오」. `src/components/home/portfolioPresets.tsx` (`Badge variant` 분기), `src/components/ui/badge.tsx`, `src/interface/enum/riskType.ts`
- 문제: 5단계를 3개 variant로 접는다 — `VERY_LOW`/`LOW`=`secondary`, `MEDIUM`=`outline`, `HIGH`/`VERY_HIGH`=`destructive`(둘 다 동일 모양). 따라서 '안전'과 '매우 안전', '위험'과 '매우 위험'이 시각적으로 같다. 관찰 5와 일치(코드 확인). 또 `destructive`(빨강)는 하락·오류 의미색과 같아 "위험 등급"이 "오류"처럼 읽힌다. 배지는 `text-xs`, 높이 `h-5`.
- 사용자 영향: 위험도가 이 목록의 핵심 선택 기준인데 5단계가 3단계로 보인다.
- 반영 (2026-10-20, 결정 `decisions.md` 2026-10-20, 명세 `docs/design-review/h-5/02-designer.md`):
  - 5단계 모두 `Badge variant="outline"` 하나로 통일하고 `destructive`는 쓰지 않는다(확인 사항 9 해결). 라벨 앞에 점 5개(`size-2`): 채움 `bg-foreground`, 비움은 속 빈 원 `border border-muted-foreground`(흰 배경 7.04:1, 계산값). 배지는 `role="img"` + `aria-label="위험도 5단계 중 N단계, 라벨"`.
  - 단계·라벨·접근성 이름은 `portfolioPresetsModel.ts`의 `riskDisplay`가 만든다(테스트 R1~R6). `badge.tsx`·`riskType.ts`는 바꾸지 않았다.
  - 확인: `pnpm check` 통과, 800px·375px 브라우저(채운 점 수와 aria-label 일치, 배지 넘침 0), gpt-reviewer 교차 검토(GPT 포함, `docs/design-review/h-5/04-review.md`).
- 구현 난이도: 컴포넌트 구조 변경 (작음).

### M-1. 추천 포트폴리오 항목의 티커 표기·터치 영역·모바일 줄바꿈 — 우선순위 중간

- 위치: `portfolioPresets.tsx`, `portfolioList.tsx` (티커 `[ VTI ]`)
- 문제: 티커를 `[ VTI ]` 문자열로 표시한다. 대괄호는 장식이며 스크린리더가 "대괄호"를 읽을 수 있다. `CardTicker`(`components/market/cardTicker.tsx`)처럼 칩 스타일이 이미 시스템에 있다. 비중이 보이지 않는다(3펀드: 60/30/10 등 데이터는 `preset.assets[].weight`에 있음). 행 전체가 클릭 가능한 것이 아니라 우측 `size-10` 화살표 버튼만 클릭된다(터치 영역은 충분하나 행을 눌러도 반응이 없다). 툴팁에는 longName·holdings·sectors가 들어 있고 트리거 `span`에 `tabIndex`가 없어 키보드·터치로 열 수 없었다(코드 확인). 화살표 `aria-label`이 모든 행에서 동일("포트폴리오 분석 시작")해 목록에서 구별되지 않는다. 티커 로딩 중에는 각 티커 자리에 `CustomSpinner`가 뜨는데 스피너에 크기가 지정돼 있지 않아 0×0으로 보일 수 있다 **(추정, `CustomSpinner`에 크기 클래스가 없음)** — 관찰 2의 "티커 자리 백틱" 순간과 관련될 수 있다.
- 반영 (2026-10-20, H-5와 같은 작업):
  - 티커는 `VTI 60%` 칩: `rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground`, 티커 `font-medium` + 비중 `text-muted-foreground`. 비중은 `formatWeightPercent`(0.6 → `60%`, `12.5%` 허용).
  - 티커 툴팁(longName·holdings·sectors)은 제거했다. 트리거 `span`에 `tabIndex`가 없어 키보드·터치로 열 수 없었다(코드 확인). 정식 이름은 Home에서 보이지 않는다(승인 c).
  - 행 전체가 링크다: 이름 `Link`(`/backtesting?presetId={id}`) + `after:absolute after:inset-0`, `aria-label` `{이름} 백테스트 시작`. after는 각지게 둔다(둥글면 모서리 클릭이 빠진다). 전역 `a` 색을 덮으려고 링크에 `text-foreground`. 키보드 포커스는 `li`의 `ring-2 ring-ring`.
  - 로딩 표시 없음: 티커·비중은 정적 데이터라 `etfInfos` 훅·스피너를 지웠다. 설명 `text-sm`, `key`는 `preset.id`.
  - 확인: 800px·375px에서 행 전체 클릭(중심·네 모서리), 탭 정지점 6개, 375px 칩 최대 2줄·넘침 0. 375px **카드 단위**로 확인했다.
- 구현 난이도: 스타일만 변경 ~ 컴포넌트 구조 변경.

### M-2. 시장 현황 캐러셀: 이중 조작과 보이는 스크롤바 — 우선순위 중간

- 위치: `trendList.tsx`, `src/lib/hooks/useHorizontalScroll.ts`, `src/styles.css`
- 문제 (모두 반영됨):
  1. `scrollbar-hide`를 쓰지만 정의가 없어 네이티브 스크롤바가 보였고, 이전/다음 버튼과 이중 조작이 됐다.
  2. 세로 휠이 캐러셀 위에서 가로 이동으로 바뀌어 `main`의 세로 스크롤이 막혔다(코드 확인). 끝에 닿아도 막았다.
  3. 카드 위에서는 드래그가 시작되지 않았고(`li`의 `stopPropagation`), 커서만 `cursor-grab`이었다. 카드 글자도 `select-none`이라 선택할 수 없었다(코드 확인).
  4. 버튼에 이름이 없었고 32px로 덮어썼다. 한 번에 320px씩 넘겨 카드 간격(336px)과 16px씩 어긋났다. 컨테이너는 포커스할 수 없었다.
  5. 카드 `w-[320px]` 고정, 오류 원문 노출, 로딩 중 크기 없는 4×4px 스피너 박스(확인 사항 8).
  6. (M-2에서 발견) H-2 카드 안 `sr-only`(absolute)가 위치 기준 조상이 없어 스크롤 영역에 잘리지 않았고, 문서 전체가 가로로 넓어졌다(H-2 이후부터).
- 반영 (2026-10-20~21, 결정 `decisions.md` 2026-10-20 M-2, 명세 `docs/design-review/m-2/02-designer.md`):
  - `styles.css`에 `@utility scrollbar-hide`를 정의했다(추가만).
  - 세로 휠 가로 변환과 마우스 드래그를 없앴다(확인 사항 10 해결). 세로 휠은 항상 `main`을 스크롤한다. 가로 이동은 버튼, 포커스한 목록의 ←/→, Shift+휠·트랙패드·터치(브라우저 기본)로 한다.
  - 버튼은 제목 줄 오른쪽 `Button size="icon-sm"`(36px), `aria-label` 이전 종목/다음 종목, `aria-controls`, 끝에서는 `aria-disabled`(포커스 유지). 한 번에 온전히 보이는 카드 수만큼(최소 1장) 넘기고, 넘기는 양은 렌더된 폭을 재서 정한다(`src/lib/horizontalScroll.ts` + 테스트).
  - 목록은 `role="region"` + `tabIndex={0}` + 포커스 링, `snap-x snap-mandatory`, 카드 `snap-start`, `overscroll-x-contain`, 카드 폭 `w-[280px] sm:w-[320px]`. 스크롤 컨테이너에 `relative`를 둬 카드 안 `sr-only`가 밖으로 새지 않게 했다.
  - 로딩은 카드 크기 스켈레톤 5장(`role="status"`)이다. 오류는 H-3·H-4 카드 형식(원문 비노출, `다시 시도`)이다. 빈 데이터 카드를 새로 뒀다. 오류여도 이전 데이터가 있으면 정상 카드를 계속 보여 준다.
  - 확인(표시된 브라우저 창, 실제 smooth·키·휠 입력. 기록은 `docs/design-review/m-2/summary.md`):
    - 800 에뮬레이션: 336px씩, 375: 296px씩 이동하고 끝 판정이 정확하다.
    - ←/→ 기본 동작으로 한 장씩 스냅 이동한다(대체 핸들러 불필요).
    - 세로 휠은 페이지로, 가로 휠은 캐러셀로 간다.
    - Tab 순서는 이전 → 다음 → 목록이다.
    - 정상·로딩 모두 `main`·문서 가로 넘침 0이다(800·375).
    - 오류 화면, 터치·트랙패드 실기기, reduced-motion 실제 미디어는 확인하지 못했다.

### M-3. 내 포트폴리오 목록의 표기 일관성 — 우선순위 중간

- 위치: `portfolioList.tsx`(목록 분기)
- 문제 (반영됨): 평가액이 무엇의 값인지 라벨이 없었고 수익률(%)도 없었다. 제목 링크는 밑줄 링크(`underline text-lg`)였고, `{n}개의 자산`과 티커 `[ VTI ]`(마우스 전용 툴팁)는 추천 포트폴리오와 표기가 달랐다. 카드 반경은 research 문서(`rounded-lg`)와 실제(`rounded-xl`)가 달랐다.
- 반영 (2026-10-21, 결정 `decisions.md` 2026-10-21 M-3, 명세 `docs/design-review/m-3/02-designer.md`):
  - (2026-11-02) 목록 화면(`/portfolio`)의 카드도 같은 모델 함수로 최종 평가액·누적 수익률을 보인다(`docs/design/portfolio.md` L-2).
  - 수치는 `dl`로 표시한다. 「최종 평가액」(`formatUsd`)과 그 아래 `초기 $10,000.00`, 「누적 수익률」(`totalReturn`은 퍼센트 단위 그대로 `formatSignedPercent`, 부호·화살표·green-700/red-700). 수익률·금액이 둘 다 0이면 `-`.
  - CAGR·MDD 등은 당시 저장 시 항상 0이라 노출하지 않았다. 2026-10-22에 저장 결함은 고쳤고, 목록은 그대로 누적 수익률만 보인다(`done.md` 「lib 정리·데이터 결함 수정」).
  - 기간 줄은 저장 날짜가 하루 앞당겨지는 결함 때문에 뺐다(사용자 결정 `decisions.md` 2026-10-21 「M-3 기간 줄 제외」). 2026-10-21에 결함을 고치고 기간 줄을 다시 넣었다(`done.md` 「lib 정리·데이터 결함 수정」).
  - 링크는 H-5와 같은 stretched link(`{이름} 상세 보기`, 행 전체 클릭·포커스 링, 오른쪽 화살표)이고, 티커는 칩 `VTI 60%`(`formatWeightPercent` 재사용)다. 툴팁·`useGetEtfInfos`·`{n}개의 자산`은 없앴다. `lg` 미만은 세로 배치.
  - 카드 반경은 코드를 바꾸지 않고 research.md를 실제 규칙(페이지 카드 `rounded-xl`, 카드 안 요소 `rounded-lg`)으로 고쳤다.
  - 순수 함수는 `portfolioListModel.ts`(테스트 22개)에 있다.
  - 확인: 게스트 실데이터(양수·음수 포트폴리오)로 800·375에서 넘침 0, 클릭 영역 정상, 색·문구가 명세와 일치한다. 브라우저 검증 중 저장 시 `user_id`가 비어 목록에 나오지 않던 결함을 찾아 별도 커밋(61d42b0)으로 고쳤다. metrics 0/0은 정상 경로로 만들 수 없어 문자열만 테스트(M7)로 확인했다. 긴 내용 레이아웃은 실데이터(앱에 있는 ETF 7개 전부, 공백 없는 이름 100자, 설명 386자)로 확인했다: 375·800에서 넘침 0, 이름 줄바꿈, 설명 2줄 자름, 칩 4줄(375)·2줄(800), 행 전체 클릭. 접근성 트리는 코드 판독만 했다(미확인).

### M-4. 문서 메타·개발 도구 — 우선순위 중간

- 위치: `src/routes/__root.tsx`
- 문제: 탭 제목이 `TanStack Start Starter`(관찰 6, 코드 확인), `<html lang="en">`(한국어 콘텐츠인데 `en`이라 스크린리더 발음·번역 제안에 영향). `TanStackDevtools`가 조건 없이 렌더된다(관찰 7). 프로덕션 번들에서 자동 제외되는지는 `@tanstack/react-devtools` 동작이라 **확인 필요**(AGENTS.md: 외부 시스템은 추측 금지) — 확인 사항 13(해결).
- 개선안: (해결: decisions.md 2026-10-21 M-4) 루트 title `Portfolio Visualizer`, 라우트별 `<화면명> | Portfolio Visualizer`, `lang="ko"`. 개발 도구는 코드를 바꾸지 않고 devtools-vite의 빌드 시 자동 제거에 맡긴다.
- 구현 난이도: 스타일만 변경 수준(메타) / 데이터·로직 변경(개발 도구 분기).

### L-1. 그 외 낮음

- (해결: decisions.md 2026-10-21 L-1) Home의 스피너 박스는 H-3·H-4·M-2에서 이미 스켈레톤으로 바뀌었다. 공용 컴포넌트는 만들지 않고, 차트 폴백(`lineChart`·`pieChart`)을 `role="status"` + sr-only + `animate-pulse motion-reduce:animate-none` 형식으로 맞췄다.
- (해결: decisions.md 2026-10-21 L-1) `CustomSpinner` 기본 `size-6`, `role="status"` + sr-only 문구. login은 `size-8`로 덮어쓴다.
- (해결: decisions.md 2026-10-21 L-1) 기존 링 색은 검정 위 1.61:1이라 미달이었다. 사이드바 링크·버튼에 `focus-visible` 2px 흰색 링(`sidebar-foreground`, 대비 21:1)을 적용했고 800px·375px 스크린샷으로 확인했다.

## 3. implementer에게 넘길 작업 목록 (파일 단위, 서로 겹치지 않음)

| 묶음 | 파일 | 내용 | 관련 항목 |
|---|---|---|---|
| A. 레이아웃 | `src/routes/_authenticated.tsx`, `src/components/gnb.tsx` | 모바일 사이드바 접힘/오버레이, `main min-w-0`, `h-dvh`, 버튼 `aria-label` | H-1 |
| B. 시장 현황 | `src/components/home/trendList.tsx`, `src/lib/hooks/useHorizontalScroll.ts`, 신규 `src/lib/horizontalScroll.ts`(+test), `src/styles.css`(`@utility scrollbar-hide` 추가만) | 숫자 표기·변동 %·화살표·기준일, 색 단일화(H-2 반영됨), 캐러셀 조작·접근성·상태(M-2 반영됨) | H-2, M-2 |
| C. 벤치마크 차트 | (반영됨) `resource.ts`, `benchmarkChartModel.ts`(+test), `benchmarkReturnTable.tsx`, `benchmarkCharts.tsx`, `index.tsx`(한 줄) | 색·점선·툴바·축·툴팁·범례·상태·표 보기·접근성 요약 | H-3 |
| D. 상단/빈 상태 | `src/components/home/titleComponent.tsx`, `src/components/home/portfolioList.tsx`, `src/routes/login.tsx`(한 줄) | (H-4 반영) CTA 항상 노출, 게스트 안내 상자·사실 문구, 빈 상태 축소, 로딩 막대, 오류 카드 H-3 형식. (M-3 반영) 라벨·누적 수익률·링크·칩, 신규 `portfolioListModel.ts` | H-4, M-3 |
| E. 추천 포트폴리오 | (반영됨) `src/components/home/portfolioPresets.tsx`, 신규 `portfolioPresetsModel.ts`(+test) | 위험도 5단계 점 게이지, 티커 칩(비중), 행 링크·aria-label, 로딩 제거 | H-5, M-1 |
| F. 공용 포매터 | `src/lib/utils.ts` | (반영됨) `formatUsd`, `formatSignedUsd`, `formatSignedPercent` 추가 | H-2, M-3 |
| G. 메타 | `src/routes/__root.tsx` | title, `lang="ko"`(해결). 개발 도구는 빌드 시 자동 제거 | M-4 |
| H. 데이터(디자이너 범위 밖, 확인 후) | `src/lib/hooks/useMonthlySeries.ts` | `forEach` 내 `return` 점검 | H-3-10 |

순서 제안: F → (A, B, C, D, E, G 병렬) . H는 확인 후 별도.

디자인 규칙 검사(`node scripts/design-check.mjs --all`) 주의: 새 스타일에서 `text-gray-*`·`bg-white` 같은 무채색 하드코딩, `style={{}}` 금지. 차트 툴팁 문자열 HTML의 `style="..."`는 검사 대상이 아니다. 차트 색(`#...`)은 `twColor` 또는 `getComputedStyle` 사용.

## 4. 확인이 필요한 사항 (디자이너가 결정할 수 없음)

1. (해결: `decisions.md` 2026-10-19) 상승/하락 색은 미국식으로 확정했고 `research.md` 「스타일 시스템」에 적었다.
2. 모바일에서 사이드바를 "기본 접힘"으로 할지 "상단 바 + 오버레이 메뉴"로 할지. 사용자가 H-1 수정을 요청해 권장안(후자)으로 구현했으나, 방식 자체를 사용자가 명시적으로 고른 것은 아니다.
3. (해결) 응답 확인 결과 최신이 `prices[0]`이고 변동은 마감된 최근 두 거래일 간 차이다. H-2 문제 3에서 정정했다.
4. (해결: `decisions.md` 2026-10-19) 새 토큰을 두지 않고 하락 텍스트에 `text-red-700`을 쓴다.
5. (해결: 2026-10-22 배치 수정·재적재, `done.md` 「lib 정리·데이터 결함 수정」) VTI·QQQ 벤치마크가 25-02부터 시작하는 것이 데이터 누락인지 확인.
6. (해결: `decisions.md` 2026-10-20) 기본 표시는 벤치마크 2 + 포트폴리오 3, 나머지는 범례로 켠다.
7. (해결: `decisions.md` 2026-10-22 「Home 추천 전략의 리밸런싱 기준」) 홈도 전략별 주기를 적용하도록 기존 월 1회 가정을 변경했다.
8. (해결, H-4·M-2) 첫 화면 빈 카드는 크기 없는 4×4px 스피너 박스였다. H-4에서 내 포트폴리오 구간을, M-2에서 TrendList 구간을 스켈레톤으로 바꿔 서버 렌더 첫 프레임에서 스피너·빈 박스가 0개다. 백틱은 H-5 이후 원래 위치(티커 자리 스피너)가 사라져 재현하지 않았다. 측정은 서버 렌더 첫 프레임 기준이다(실제 지연 환경 프레임 관찰은 하지 않음).
9. (해결: `decisions.md` 2026-10-20) 위험도는 중립 outline + 점 게이지로 표시하고 `destructive`를 쓰지 않는다.
10. (해결: `decisions.md` 2026-10-20 M-2) 세로 휠 가로 변환을 없앴다. 세로 휠은 항상 `main` 세로 스크롤이다.
11. (해결: `decisions.md` 2026-10-21 M-3) `totalReturn`(퍼센트)·`finalAmount`는 노출한다. `cagr`·`mdd`·`volatility`·`sharpRatio`는 저장 시 항상 0이라 노출하지 않는다(`backtesting/index.tsx` 195~202행, `plan.md` 열린 작업 7).
12. (해결: `decisions.md` 2026-10-21 M-3) `rounded-xl`이 앱 전체 관행(`ui/card.tsx` 포함)이고 카드 안 요소가 `rounded-lg`인 두 단계 규칙으로 `research.md`를 정정했다.
13. (해결: decisions.md 2026-10-21 M-4) `@tanstack/devtools-vite` 0.7.0의 `removeDevtoolsOnBuild`(기본 true)가 빌드에서 devtools를 제거한다. 산출물 grep으로 확인했다.

## 5. 추가 제안 (범위 밖, 짧게)

- 다른 화면(`/backtesting`, `/portfolio`, `/market`)에도 같은 금액·퍼센트 포매터와 반응형 레이아웃(H-1)이 영향을 준다. 각 화면 점검은 별도 요청 시 진행.
- `useMonthlySeries.ts`의 `console.log('filteredData', ...)`는 렌더마다 대용량 출력을 남긴다(개발 편의 코드로 보임, 정리 제안).
