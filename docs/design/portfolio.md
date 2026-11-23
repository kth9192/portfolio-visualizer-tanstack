# 포트폴리오 목록(`/portfolio`)·상세(`/portfolio/$id`) 디자인 명세

- 대상
  - 목록: `src/routes/_authenticated/portfolio/index.tsx`, `src/components/portfolio/portfolioList.tsx`, `portfolioListItem.tsx`, `src/components/dialog/deletePortfolioDialog.tsx`
  - 상세: `src/routes/_authenticated/portfolio/$id.tsx`(`getChartOptions`·`RouteComponent`), `src/components/portfolio/portfolioDetailModel.ts`(`savedMetricsDisplay`), `src/components/riskBubbleCard.tsx`, `src/components/chart/bubbleChart.tsx`
  - 재사용 원본: `src/components/home/portfolioList.tsx`·`portfolioListModel.ts`·`benchmarkChartModel.ts`·`benchmarkReturnTable.tsx`, `src/components/backtesting/portfolioMetrics.tsx`·`backtestingChartModel.ts`
- 근거: 메인 세션이 개발 서버(로그인, 저장 포트폴리오 「3펀드 포트폴리오」 1개)에서 관찰한 사실 9건과 스크린샷 6장 + 코드 대조. **스크린샷 6장은 모두 직접 열어 보았다**(목록 395px, 목록 1024px, 상세 1024px 상단·백테스트 차트·버블 차트, 상세 375px 상단). 직접 보지 못한 것(삭제 대화상자, 목록의 빈·오류 상태, 상세의 로딩·오류·없음, 375px의 차트·버블 영역, 키보드 포커스, 터치)은 **(추정)** 또는 **(코드 확인)** 으로 구분한다.
- 기준: `docs/research.md` 「스타일 시스템」, `docs/design/home.md`·`backtesting.md`·`market.md`. 새 토큰·라이브러리는 만들지 않는다.
- 확정된 규칙을 그대로 쓴다: 미국식(상승 `text-green-700`·하락 `text-red-700`·보합 `text-muted-foreground`, 부호·화살표 병행), `formatUsd`·`formatSignedPercent`, 결과 차트 규칙(포트폴리오 `sky-600` 실선·벤치마크 점선·툴바 끔·0% 기준선·`yyyy-MM`·툴팁 `rounded-lg`·`APEX_TOOLTIP_RESET_CLASS`·`chart.accessibility.description`·표로 보기·가정 부제), 지표 타일 6개(backtesting 결정 10·11: MDD는 `text-foreground`, 설명은 타일 안에 늘 보이는 한 줄).
- (참고) `designer.md` 요약의 「Card `rounded-lg`」는 낡았다. 정본은 「페이지 카드 `rounded-xl`, 카드 안 요소 `rounded-lg`」(`research.md` 103행)이고 이 명세는 정본을 따른다.
- 항목 ID: **L-n = 목록, D-n = 상세**.

## 1. 요약 (가장 중요한 문제)

1. **목록이 좁은 폭에서 깨지고(L-1), 내용이 부실하다(L-2).** 395px에서 main이 463px로 넘쳐 「삭제」가 화면 밖에 있다. 카드는 Home 목록이 이미 보여 주는 최종 평가액·누적 수익률이 없고 `$ 10,000`(소수 없음) 같은 별도 표기를 쓴다.
2. **상세 차트가 Home·백테스트에서 고친 문제를 그대로 갖고 있다(D-1).** 포트폴리오가 빨간 실선, 벤치마크 초록·파랑 실선, 툴바 노출, 영어 「Portfolio」, `-500.00%`식 축, 줄무늬 grid, 기간·가정 없음. 데이터가 오기 전에는 1970년 점 하나를 그린다.
3. **상세의 정보 구조가 어긋난다(D-2, D-3).** 지표 4+2개 카드(백테스트 6타일과 다름, 변동성 없음), 구성 종목·비중이 화면에 없고, 목록·수정으로 가는 길이 없다. 버블 차트는 축 눈금이 어색하고 흰 글자가 밝은 버블 위에 있으며 포트폴리오 자체 점이 없다.

## 2. 문제 목록

### L-1. 395px에서 가로로 넘치고 「삭제」가 화면 밖 — 우선순위 높음

> **반영(2026-11-02).** 카드는 `li`, 본문 아래 구분선 + 버튼 줄(`relative z-10`), stretched link, 모든 열 `min-w-0`, 칩·메타 줄 `flex-wrap`. 측정: 375px `main` 375/375, 「수정」 right 275·「삭제」 right 343(카드 안).

- 위치: `portfolioListItem.tsx` 25·26행(`flex justify-between items-start`), 72행(버튼 묶음 `flex gap-2 ml-4`), 48행(메타 줄 `flex items-center gap-6`), 63행(비중 `ul.flex.gap-2`)
- 문제 (스크린샷 확인): 395px에서 main `scrollWidth 463`. 왼쪽 열 `div.flex-1`에 `min-w-0`이 없어 내용이 줄지 않고 버튼 묶음을 오른쪽으로 민다. 「수정」은 카드 테두리에 걸치고 「삭제」는 화면 밖이며 페이지 하단에 가로 스크롤이 생긴다. (코드 확인) 비중 `ul`에 `flex-wrap`이 없어 종목이 많으면(상한 10개) 다시 넘친다. 메타 줄도 `flex-wrap`이 없어 「생성일: 2026.11.02」가 칸 안에서 두 줄로 꺾인다(스크린샷).
- 사용자 영향: 모바일에서 삭제할 수 없고, 수정 버튼이 반쯤 잘려 있어 누르기도 어렵다. 가로 스크롤은 화면이 깨졌다는 인상을 준다.
- 개선안:
  - 카드를 `li`(목록은 `ul`)로 하고 구조를 세로 2단으로 바꾼다. 본문(이름·설명·칩·지표) 아래에 구분선 + 버튼 줄을 둔다. 버튼은 화면 폭과 무관하게 항상 같은 자리에 있어 넘칠 수 없다.
    - 카드: `group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring/50 sm:p-6`
    - 본문: `flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6`. 모든 자식 열에 `min-w-0`.
    - 이름: `break-words`(공백 없는 긴 이름 대비).
    - 칩 줄: `flex flex-wrap items-center gap-1.5`(L-2의 칩 형식).
    - 메타 줄: `flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground`.
    - 버튼 줄: `relative z-10 flex flex-wrap justify-end gap-2 border-t border-border pt-4`. 375px에서는 `justify-stretch` 대신 두 버튼 모두 `h-12 sm:h-9`(터치 영역, backtesting M-2와 같은 기준)로 두고 한 줄에 둘이 들어가게 한다.
  - 카드 전체를 누를 수 있게 Home 목록과 같은 stretched link(`after:absolute after:inset-0`)로 하고, 버튼 줄은 `relative z-10`으로 링크 위에 올린다.
- 구현 난이도: 컴포넌트 구조 변경(스타일 중심)

### L-2. 카드의 정보: 성과가 없고 표기가 Home과 다르다 — 우선순위 높음

> **반영(2026-11-02).** Home 모델 함수(`portfolioMetricsDisplay`·`initialAmountLabel`·`formatPortfolioPeriod`)로 최종 평가액·누적 수익률(화살표+색)·기간을 보인다. 칩은 Home과 같은 모양을 `portfolioAssetChips.tsx`로 만들어 목록·상세가 같이 쓴다. 메타 줄은 `생성 yyyy.MM.dd`·`수정 yyyy.MM.dd` 글자만, 주기 배지는 `Badge variant="secondary"`.

- 위치: `portfolioListItem.tsx` 48~69행(메타·비중), `src/lib/utils.ts`의 `formatWithCommas`
- 문제 (스크린샷·코드 확인): 이름·설명·`$ 10,000`·생성일·수정일·비중 텍스트만 있고 결과가 없다. `$ 10,000`은 달러 **아이콘** + `formatWithCommas`(소수 없음)라 규칙 `$10,000.00`(`formatUsd`)과 다르다. 의미도 불분명하다(초기 금액인지 현재 가치인지). 비중은 `VTI (60%)` 줄글인 반면 Home은 칩 `VTI 60%`이다. 같은 데이터를 두 화면이 다르게 보여 준다. 저장 지표 `totalReturn`·`finalAmount`는 이미 목록 조회(`usePortfolios`)에 실려 오고 Home이 쓴다(코드 확인).
- 사용자 영향: 여러 개를 저장해도 어느 것이 더 나은지 상세를 하나씩 열어 봐야 한다. 이 화면의 존재 이유(저장한 것을 비교·관리)가 약하다.
- 개선안: Home 목록(`home/portfolioList.tsx` 89~165행)의 구조와 모델 함수를 그대로 쓴다. 새 표기 규칙을 만들지 않는다.
  - 오른쪽(lg 이상) 또는 아래(lg 미만) `dl`:
    - 「최종 평가액」 `formatUsd`(`portfolioMetricsDisplay().amountText`), 아래 `초기 $10,000.00`(`initialAmountLabel`)
    - 「누적 수익률」 `+371.37%`(방향 화살표 + `text-green-700`/`text-red-700`/`text-muted-foreground`, 값이 없으면 `-`와 sr-only 「계산된 값이 없습니다」), 아래 `기간 2011.01 ~ 2026.10`(`formatPortfolioPeriod`)
  - 비중: `ul aria-label="구성 종목과 비중"` + Home과 같은 칩(`rounded-full border border-border bg-card px-2.5 py-0.5 text-sm`, `font-medium` 티커 + `text-muted-foreground` 비중, `sortByWeightDesc`·`formatWeightPercent`).
  - 메타 줄의 `$` 아이콘·초기 금액은 지운다(위 「초기 …」로 대체). 날짜는 `생성 2026.11.02 · 수정 2026.11.02`(아이콘 `Calendar`/`SquarePen` 제거, 글자만. 「수정」 버튼과 같은 연필 아이콘을 재사용하지 않기 위함, L-3).
  - 리밸런싱 배지: 손으로 만든 `span` 대신 `ui/badge`의 `Badge variant="secondary"`.
  - 방향 색·아이콘 상수는 `home/portfolioList.tsx`에 모듈 안 const로 있다. 새 파일로 옮기지 말고 `utils.ts`의 `DIRECTION_TEXT_CLASS`/`directionOf` + lucide `ArrowUp`/`ArrowDown`/`Minus`로 목록에서 다시 쓴다(Home 파일은 건드리지 않는다). 공유 추출은 「추가 제안」.
- 구현 난이도: 컴포넌트 구조 변경(모델 함수는 재사용, 신규 로직 없음)

### L-3. 행 동작 버튼: 번개 아이콘, 분홍 삭제, 이름 없는 버튼, 확인 문구 — 우선순위 중간

> **반영(2026-11-02).** 「수정」 `outline`+`Pencil`(링크), 「삭제」 `outline`+`text-red-700`+`Trash2`, 둘 다 `aria-label="{이름} 수정/삭제"`, 모바일 `h-12`. 대화상자는 `name` prop과 「되돌릴 수 없습니다」 문구(브라우저에서 열어 확인 후 취소). 버튼의 「삭제중...」 문구는 낙관적 제거로 거의 보이지 않아 지웠다.

- 위치: `portfolioListItem.tsx` 72~98행, `deletePortfolioDialog.tsx`
- 문제:
  1. (스크린샷) 「수정」이 번개(`Zap`) 아이콘 + 채운 남색이다. 번개는 "실행/빠름"으로 읽혀 수정과 맞지 않고, 카드마다 가장 눈에 띄는 요소가 수정 버튼이 된다. 수정 진입은 `/backtesting?id=`로 이동해 다시 실행해야 저장되는 흐름이라 가벼운 동작이 아니다.
  2. (코드 확인) 「삭제」는 `variant="destructive"`(분홍 배경 + `text-destructive`). `text-destructive`(`#e23b4a`)는 흰 배경 대비 약 4.2:1로 AA 미달(backtesting H-2와 같은 값, 계산값).
  3. (코드 확인) 카드가 여러 개면 「수정」·「삭제」가 같은 이름으로 반복돼 스크린리더·키보드 사용자는 어느 포트폴리오의 버튼인지 모른다.
  4. (코드 확인) 확인 대화상자는 있다(`DeletePortfolioDialog`). 문구가 「포트폴리오를 삭제하시겠습니까?」 하나뿐이고 이름과 되돌릴 수 없음이 없다. `portfolioId` prop은 쓰이지 않는다.
- 사용자 영향: 번개 아이콘 때문에 실행·즉시 동작으로 오해한다. 같은 이름을 가진 버튼이 쌓이면 잘못된 카드를 지울 수 있다.
- 개선안:
  - 「수정」: `Button variant="outline" size="sm"` + lucide `Pencil`(`aria-hidden`), `aria-label="{이름} 수정"`.
  - 「삭제」: `Button variant="outline" size="sm"` + `className="text-red-700 hover:text-red-700"` + lucide `Trash2`, `aria-label="{이름} 삭제"`. 색 외에 아이콘·글자 「삭제」가 같이 있으므로 색만으로 전하지 않는다.
  - 대화상자: `name` prop을 받아 설명을 「「3펀드 포트폴리오」를 삭제할까요? 저장된 설정과 성과 지표가 함께 삭제되며 되돌릴 수 없습니다.」로. 제목 「포트폴리오 삭제」, 취소·삭제 버튼은 그대로.
  - 삭제 진행 중 문구 「삭제중...」은 낙관적 제거(`useDeletePortfolio.onMutate`)로 카드가 곧바로 사라져 거의 보이지 않는다. 변경 불필요.
- 구현 난이도: 스타일만 변경 + 대화상자 prop 한 개

### L-4. 목록 화면 머리·상태·제목 구조 — 우선순위 중간

> **반영(2026-11-02, 결정 3).** 머리 「포트폴리오 만들기」, 게스트 안내(Home과 같은 문구를 `guestNotice.tsx`로 추출해 Home 제목도 이것을 쓴다), H1 → H2, 로딩 스켈레톤, 점선 없는 빈 상태, 「총 n개」. 빈·오류·로딩 상태는 브라우저에서 재현하지 않았다.

- 위치: `index.tsx` 27~32행, `portfolioList.tsx` 11행(`if (isLoading) return null`)·36~43행(빈 상태)·53~56행
- 문제:
  1. (코드 확인) 이 화면에 새로 만들기 진입점이 없다. Home은 「포트폴리오 만들기」를 항상 두는데(`titleComponent.tsx`) 목록에서는 사이드바 말고 길이 없다. 빈 상태에만 같은 버튼이 있다.
  2. (코드 확인) 제목 구조: H1 「내 포트폴리오」 다음 바로 카드 이름이 `h3`다(H2 없음).
  3. (코드 확인) 로딩 중 `null`을 돌려 빈 화면이 된다(loader가 미리 불러오므로 대개 보이지 않으나, 오류 후 재조회·네비게이션 지연 때 깜빡임, 추정). Home은 `role="status"` 스켈레톤을 쓴다.
  4. (코드 확인) 빈 상태 상자는 `border-2 border-dashed bg-muted`와 `CircleOff` 아이콘(`bg-muted-foreground`)이다. Home·backtesting의 빈 상태는 점선 상자 없이 문장 + 버튼이다. 내용 자체는 쓸 만하다.
  5. 테스트(게스트) 계정은 만든 포트폴리오가 하루 뒤 삭제된다는 안내가 이 화면에 없다. 저장물을 관리하는 화면이라 가장 알맞은 곳이다.
  6. 「총 1개의 포트폴리오」가 목록 아래 가운데 정렬 구분선 아래에 떨어져 있다(스크린샷). 기능상 문제는 없다.
- 개선안:
  - 머리: Home과 같은 구조. `flex flex-col gap-4 md:flex-row md:items-center md:justify-between`, 왼쪽 H1 + 부제, 오른쪽 `Button asChild`(`<Link to="/backtesting">포트폴리오 만들기</Link>`, `w-full md:w-auto`). 문구는 Home과 같이 「포트폴리오 만들기」. 목록이 비었을 때도 머리 버튼이 있으므로 빈 상태 안의 중복 버튼은 지워도 된다(Home이 같은 방식, 결정 3과 연동).
  - 카드 이름은 `h2`(`text-xl font-medium tracking-tight`). 목록은 `ul` + 카드 `li`.
  - 로딩: Home 목록과 같은 스켈레톤(`h-24 w-full rounded-xl bg-muted animate-pulse motion-reduce:animate-none`, `role="status"`, sr-only 「포트폴리오를 불러오는 중입니다」).
  - 오류 상태는 현재 형식(「포트폴리오를 불러올 수 없습니다」 + 다시 시도, `role="alert"`)을 유지한다. `h3` → `h2`.
  - 빈 상태: 점선 상자·아이콘을 걷고 `rounded-xl border border-border bg-card p-6` 안에 H2 「아직 저장한 포트폴리오가 없어요」 + 「백테스트를 실행하고 저장하면 여기에 모입니다.」 한 줄 + 위의 머리 버튼에 맡김. 문구는 Home 빈 상태(「아직 만든 포트폴리오가 없어요…」)와 결을 맞춘다.
  - 게스트 안내: 결정 3에서 쓰기로 하면 Home `titleComponent.tsx` 36~49행과 같은 `role="note"` 상자(문구 동일)를 머리 아래에. 게스트 판별은 Home과 같이 `useRouteContext({ from: '/_authenticated' })` + `titleDisplay(session.user)`(`research.md` 「인증」, hydration 위험 때문에 `authClient.useSession`은 쓰지 않는다).
  - 「총 n개」는 유지(낮음). 필요하면 부제 오른쪽으로 올려 `총 1개`로 줄인다.
- 구현 난이도: 컴포넌트 구조 변경

### D-1. 백테스트 차트: Home·백테스트 규칙 재사용 — 우선순위 높음

> **반영(2026-11-02, 결정 1 (a)).** 백테스트 결과의 옵션·부제를 `backtestingChartModel.ts`의 `buildResultChartOptions`·`buildResultChartSubtitle`로, 벤치마크 안내·표로 보기를 `resultChartFooter.tsx`로 빼 두 화면이 쓴다(백테스트 테스트 51개 그대로 통과). 브라우저: 계열 `3펀드 포트폴리오` sky-600 실선, VTI 점선 6, QQQ 점선 2, 툴바 0개, y축 `+500%`·`0%`, x축 `yyyy-MM`. 1970 점 폴백과 `lineChartDescription.ts`(이 화면 전용이던 접근성 요약)를 지웠다.

- 위치: `$id.tsx` 41~131행(`getChartOptions`), 196~239행(`reworkChartSeries`), 429~453행(차트 카드)
- 문제 (스크린샷·코드 확인):
  1. 색: `colors`가 `red-500, blue-600, green-500` 고정 순서(55행)라 포트폴리오=빨강, VTI=파랑, QQQ=초록. 상승 곡선이 빨간 선이라 하락 의미색과 충돌하고, `green-500`은 흰 배경 대비가 낮다(약 2.5:1, 계산값·추정). 세 선 모두 `stroke.width: 2` 실선(120행)이라 포트폴리오와 벤치마크 구분이 없다.
  2. 이름: 범례·툴팁이 `Portfolio`(영어)와 `VTI (벤치마크)`로 섞인다(198·230행).
  3. 툴바: `toolbar.show: true`(49행). 월별 점 몇백 개에 줌·다운로드 메뉴는 잡음이다.
  4. 축·툴팁: y축 `toFixed(2)%`(`-500.00%`~`1500.00%`, 부호 없음, 0% 기준선 없음), x축 `yy-MM`/`yyyy-MM-dd` 갈림(63행), 툴팁 값은 부호 없는 `toFixed(2)%`에 시리즈 색 글자(107행, 인라인 `style`). 날짜를 `seriesX[0][dataPointIndex]`로 구해 계열 길이가 다르면 다른 달 값이 섞일 수 있다(추정, backtesting H-3-4와 같음). 툴팁 상자를 지우는 `APEX_TOOLTIP_RESET_CLASS`가 없다.
  5. grid: `borderColor '#e7e7e7'`, `row.colors ['#f3f3f3','transparent']`(124~130행)로 가로 줄무늬가 생긴다(스크린샷의 0%~1500% 사이 회색 띠). 규칙은 `#e2e2e7` 단색이고 줄무늬는 backtesting에서 `transparent`로 끄기로 했다(코드 확인).
  6. 시간대: `datetimeUTC: false`(62행)와 툴팁의 `date-fns format`은 로컬 시각이다. x는 `new Date('2011-01')`(UTC 자정)이므로 UTC 이전 시간대(미국 동부·서부 사용자)에서는 한 달 앞(`2010-12`)으로 보일 수 있다 **(가설, 한국 시간대에서는 문제 없음. 백테스트는 `datetimeUTC: true`로 이 문제가 없다)**.
  7. 제목·기간·가정 없음: 카드 제목 「백테스트 차트」가 `CardTitle`(heading 아님)이고 주황 맥박 아이콘(`Activity text-orange-600`)은 의미가 없다. 기간, 기준(수정 종가·배당 재투자), 시작 달 0%, 리밸런싱 주기, 수수료·세금 미반영이 없다.
  8. 상태: 월별 데이터가 오기 전에는 `[{ x: 0, y: 0 }]`(198~206행)를 그려 1970년 점 하나가 있는 축이 보인다(추정, 브라우저 미확인). 월별 데이터 오류는 차트 위 `text-destructive` 한 줄만 있고 빈 차트는 그대로다. 벤치마크 로딩 안내가 없다. 높이는 옵션 `height: 400`과 컨테이너 `h-80`이 어긋난다.
  9. 벤치마크 기준월: 상세는 벤치마크를 저장 기간(`setting.startDate`~`endDate`)으로 자르고 그 구간 첫 달을 0%로 둔다(214~234행). 백테스트는 포트폴리오 첫 달~마지막 달(`buildBenchmarkSeriesItems`)로 맞춘다. 저장 시작일이 실제 계산 시작 달과 다른 옛 포트폴리오에서는 두 선의 0% 기준이 어긋난다(추정, 확인 필요 2).
- 사용자 영향: 가장 중요한 비교 차트에서 선을 잘못 읽고("빨강=손실"), 어느 선이 내 포트폴리오이고 어떤 기준의 수치인지 알 수 없다. Home·백테스트에서 본 규칙과 달라 같은 데이터가 다르게 읽힌다.
- 개선안: 같은 규칙을 새로 만들지 않고 같은 함수를 쓴다.
  - 계열: `buildPortfolioSeriesItem(portfolioData.name, simulationData)`(sky-600 실선, 이름은 저장한 이름), `buildBenchmarkSeriesItems(benchmarks, simulationData)`(VTI `--foreground` 점선 6, QQQ gray-500 점선 2 — 색은 2026-11-02 VTI `blue-900`·QQQ `fuchsia-500`으로 변경, 첫 달 0% 재기준). `reworkChartSeries`·`getChartOptions`의 색·벤치마크 가공을 걷어 낸다.
  - 옵션: `portfolioMetrics.tsx`의 `useMemo` 안 옵션(툴바·줌 끔, 0% 기준선, `formatAxisPercent`, `datetimeUTC: true`·`yyyy-MM`, 범례 위쪽 왼쪽, `legendFormatter`, 호버한 월 기준 `buildTooltipRows`/`buildTooltipHtml`, `grid #e2e2e7` + 줄무늬 `transparent`, `chart.accessibility.description: buildAriaDescription`)를 **한 곳으로 빼서 두 화면이 쓴다**(결정 1: 추출 vs 복사). 래퍼에 `APEX_TOOLTIP_RESET_CLASS`.
  - 카드: 백테스트와 같은 `section.flex.flex-col.gap-4.bg-card.rounded-xl.border.border-border.p-6`, 제목 `h2.text-lg.font-medium.tracking-tight` 「누적 수익률」, 부제 두 줄(백테스트와 같은 문구).
    - 1줄: `{첫 달} ~ {끝 달} ({n년 m개월}) · 월별 누적 수익률(수정 종가, 배당 재투자 기준) · 시작 달을 0%로 둡니다`
    - 2줄: `실선은 내 포트폴리오, 점선은 시장 벤치마크입니다. {분기별} 리밸런싱 · 수수료·세금 미반영`
    - 개월 수는 백테스트와 같이 시뮬레이션 길이로(`formatPeriodMonths(length - 1)`).
  - 아이콘 `Activity`·주황색은 지운다.
  - 높이: `options.chart.height`·`containerClass h-80`을 지우고 `h-96 md:h-[28rem] w-full`(백테스트와 같음), 로딩·오류 상태도 같은 높이.
  - 표로 보기: 백테스트처럼 접는 「표로 보기」(`BenchmarkReturnTable` + `buildTableRows`)를 차트 아래에 둔다.
  - 상태(아래 표 참조). 1970 점 폴백은 없애고 월별 데이터가 올 때까지 스켈레톤을 보인다.
- 구현 난이도: 컴포넌트 구조 변경(공유 옵션 추출이 선행)

### D-2. 상세의 정보 구조: 지표·구성·기간·이동 — 우선순위 높음

> **반영(2026-11-02, 결정 2·5·6).** 6타일은 `performanceTiles.tsx`(백테스트와 공유, 샤프 두 화면 모두 소수 둘째 자리)로 저장값을 보인다. 머리: 목록 링크, 「수정」·「삭제」(결정 5, 삭제 성공 시 `/portfolio`로 이동), 설명, 메타 한 줄, 구성 칩. 「백테스팅 설정」 카드와 생성일 배지는 지웠다. H1 굵기는 후속 결정으로 `font-medium`(아래 결정 줄). 375px `main` 375/375, 타일 2열.

- 위치: `$id.tsx` 278~427행, `portfolioDetailModel.ts`
- 문제 (스크린샷·코드 확인):
  1. 지표: 작은 카드 4개(총 수익률·자산 가치·연평균 수익률·샤프) + 큰 카드 1개(MDD) + 설정 카드가 3군데로 흩어져 있다. 지표마다 아이콘 색이 다르고(초록 추세·파랑 $·보라 과녁·주황 맥박) 이 색들은 의미가 없다. MDD만 `text-3xl`·`text-red-700`이다. 백테스트의 6타일(누적 수익률·MDD·CAGR·최종 금액·변동성·샤프)과 용어·구성이 다르다(「총 수익률」「자산 가치」「연평균 수익률」, 변동성 없음). 결정 10으로 백테스트는 MDD를 `text-foreground`로 했는데 여기는 빨강이라 같은 값이 화면마다 다른 색이다. 샤프는 여기 `toFixed(2)`(`0.81`), 백테스트는 `toFixed(3)`(`0.810`)이다(결정 2).
  2. 구성: 포트폴리오가 어떤 종목을 몇 % 담았는지가 상세 화면 어디에도 없다(버블 차트 툴팁에만 있다). 목록에는 있는데 상세에서 사라졌다.
  3. 기간 표기: 「시작일 2011-01-01 / 종료일 2026-10-01」은 일 단위처럼 보이지만 월 선택값(항상 1일)이다. 종료일이 「10월 1일」로 읽혀 2026-10 말까지의 결과로 이해되지 않는다. Home·목록은 `2011.01 ~ 2026.10` 형식이다. 날짜 형식도 상세 `2026년 11월 02일 생성`, 설정 `2011-01-01`, 목록 `2026.11.02`로 세 가지다.
  4. 이동: 목록으로 돌아가는 링크도, 수정 진입도 없다(사이드바만 있다). 관찰 9와 코드 일치.
  5. 제목 구조: H1 뿐이고 섹션 제목이 모두 `CardTitle`(div)이다(관찰 4). H1은 `font-bold`로 목록 H1(`font-medium`)·Home·백테스트와 다르다.
  6. 375px: 제목 옆 생성일 배지가 폭을 차지해 「3펀드 포트폴/리오」로 줄바꿈된다(스크린샷). 지표 카드가 한 줄에 하나라 5개가 세로로 쌓인다(스크린샷은 4번째까지만 보임, 나머지는 코드 추정).
  7. 값이 없는 옛 포트폴리오(2026-10-22 이전 저장): `savedMetricsDisplay`가 CAGR·MDD·샤프를 `-`로 보이고 CAGR 타일만 「다시 저장하면 계산됩니다」를 쓴다. MDD·샤프 타일에는 이유가 없다(코드 확인).
- 사용자 영향: 가장 먼저 봐야 할 핵심 두 값(수익률·MDD)이 어디에 있는지 화면마다 다르고, 이 포트폴리오가 무엇으로 구성돼 있는지 확인하려면 버블 차트에 마우스를 올려야 한다. 샤프 `0.81`과 `0.810`이 같은 값인지 헷갈린다. 모바일에서 첫 화면에 지표가 하나만 보인다.
- 개선안: 아래 구조로 바꾼다(백테스트 결과와 같은 섹션·타일 클래스).
  1. **머리**(`flex flex-col gap-3`)
     - 위 줄: `Button asChild variant="ghost" size="sm"` `<Link to="/portfolio"><ArrowLeft aria-hidden/> 내 포트폴리오</Link>`(화면 왼쪽 맞춤).
     - H1 `text-3xl font-medium tracking-tight break-words` + 오른쪽 `Button asChild variant="outline" size="sm"` 「수정」(lucide `Pencil`, `to="/backtesting" search={{ id }}`, `aria-label="{이름} 수정"`). 375px에서는 H1 아래 한 줄(`flex-col sm:flex-row sm:items-start sm:justify-between gap-3`).
     - 설명 `text-sm text-muted-foreground`(없으면 생략).
     - 메타 한 줄(`flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground`, 항목 사이 `·`는 CSS가 아니라 각 `span` 앞 글자): `기간 2011.01 ~ 2026.10` · `분기별 리밸런싱` · `초기 $10,000.00` · `생성 2026.11.02`. 생성일 배지는 지운다. 「백테스팅 설정」 카드도 지운다(같은 정보).
     - 구성 칩(L-2와 같은 칩, `ul aria-label="구성 종목과 비중"`).
  2. **성과 지표** `section`(H2 「성과 지표」): `dl.grid.grid-cols-2.md:grid-cols-3.gap-4`에 타일 6개, 백테스트 결과와 같은 순서·같은 이름·같은 설명(`누적 수익률`, `MDD (최대 낙폭)`, `CAGR (연평균 성장률)`, `최종 금액`+부제 `시작 $10,000.00`, `변동성 (연간)`, `샤프 비율`). 값 색은 누적 수익률·CAGR만 방향색, 나머지 `text-foreground`.
     - 타일 마크업은 `portfolioMetrics.tsx`의 로컬 `MetricTile`을 공유 파일로 추출해 같이 쓴다(결정 1). 이때 `dd`에 `min-w-0 break-words`를 더한다: 375px에서 타일 안쪽 폭이 약 107px(계산값: 375−페이지 32−섹션 48−gap 16 → 2열 139.5px−타일 패딩 32)라 큰 금액(예: 시작 $1,000,000,000.00의 몇 배)이 넘칠 수 있다(추정; 백테스트에도 같은 위험).
     - 변동성: `savedMetricsDisplay`에 `volatilityText`(`(volatility*100).toFixed(2)%`, 백테스트와 같음)를 더한다.
     - 옛 데이터(`notComputed`): 값 `-`인 타일을 그대로 두고 섹션 제목 아래 `role="note"` 한 줄 「이 포트폴리오는 지표 일부가 저장되지 않았습니다. 수정에서 다시 실행해 저장하면 채워집니다.」(`text-sm text-muted-foreground`). 타일 부제는 그대로.
  3. **누적 수익률** `section`(D-1), 4. **리스크-수익률** `section`(D-3).
  - 섹션 순서가 백테스트와 다른 점(여기는 지표 → 차트): 상세는 "저장한 결과를 읽는 화면"이라 핵심 숫자를 먼저 두는 편이 맞다. 백테스트는 "실행 → 차트 확인" 흐름이라 차트가 먼저다.
  - 날짜 형식: 사용자에게 보이는 날짜는 `yyyy.MM.dd`(생성·수정), 기간은 `yyyy.MM ~ yyyy.MM`으로 통일한다. 차트 축·툴팁의 `yyyy-MM`은 차트 규칙이라 그대로 둔다.
- 구현 난이도: 컴포넌트 구조 변경 + 모델 함수 추가

### D-3. 리스크-수익률 버블 차트 — 우선순위 높음

> **반영(2026-11-02, 결정 4 (a)).** 축·점·툴팁·설명은 `riskBubbleModel.ts`(+테스트). 브라우저: 눈금 `0% 5% 10% 15% 20%` / `0% +5% … +20%`, 연한 채움 + 색 테두리 + 어두운 라벨, 「내 포트폴리오」 점(변동성 12.85%, CAGR +10.35%), 툴바 없음, 표로 보기. (2026-11-02 후속, 사용자 결정) 버블을 진한 채움(불투명) + 흰 테두리로 바꾸고 글자색은 버블마다 흰색/어두운 색 중 4.5:1을 넘는 쪽을 고른다(`pickLabelColor`, 10색+포트폴리오 테스트). 「내 포트폴리오」 버블은 sky-600 위 흰·어두운 글자가 모두 4.5:1 미만이라 `sky-700`이다. 외부 동작 관측 두 가지는 `research.md` 차트 절에 적었다(테두리는 `markers.strokeColors`, 점 하나짜리 계열은 라벨이 두 번 그려짐). 확인 필요 4(정합성)는 종목 1개 테스트로 같은 값을 확인했다.

- 위치: `riskBubbleCard.tsx` 28~94행(옵션), 96~121행(카드), `bubbleChart.tsx`
- 문제 (스크린샷·코드 확인):
  1. 축 눈금: x `0.00% 2.01% 4.02% … 20.10%`, y `0.00% 4.79% 9.58% 14.37% 19.16%`. 이유: 축 `min`/`max`를 `최대 + (최대−최소)×0.5` 같은 임의 값으로 줘서(46~47·57~58·64~65행) 끝 값이 어색하고 Apex가 그 범위를 균등 분할한다(가설). 소수 둘째 자리 `%`가 눈금마다 붙어 읽기 어렵다.
  2. 글자 대비: 버블 안 라벨(VTI·VXUS·BND)은 Apex 기본 흰 글자 11px이고 버블은 기본 팔레트(밝은 파랑 `#008FFB`·초록 `#00E396`·주황 `#FEB019`)에 `opacity 0.8`이다. 흰 글자 대비가 매우 낮다(스크린샷에서 VXUS·BND 라벨이 읽기 어렵다. 계산값: 흰색 대 `#00E396` 약 1.6:1, `#FEB019` 약 1.8:1). 색도 다른 화면의 종목 색과 무관하다.
  3. 의미: 버블 크기가 무엇인지 안 쓰여 있다. (코드 확인) `z = 비중^0.25`라 비중에 비례하지 않는다. 포트폴리오 자체 점이 없어 "분산하면 위험이 줄었는가"를 볼 수 없다(저장 지표 변동성·CAGR로 점 하나를 더할 수 있다, 확인 필요 4).
  4. 툴팁: `p-3` 안에 텍스트만 있어 Apex 기본 상자 스타일이 그대로 보인다(상자·모서리·그림자는 규칙과 다름, 추정). 값 `수익률: 13.90%`는 부호 없음, 이름 「수익률」은 CAGR인지 구분 안 됨, 티커를 `escapeHtml` 없이 문자열에 넣는다(ETF 티커라 위험은 낮음).
  5. 툴바: 기본 툴바(줌·이동·메뉴)가 보인다(스크린샷).
  6. 접근성: 제목이 heading이 아니고, `chart.accessibility.description`·표 대안이 없다. 카드 제목 옆 주황 아이콘은 장식이다.
  7. 제목·기간·단위 설명 없음. 카드 `min-h-100`(400px)로 높이가 정해져 로딩 중 빈 공간만 있다(추정).
- 사용자 영향: "이 종목이 위험 대비 얼마나 벌었는가"가 이 차트의 목적인데, 눈금이 어색하고 라벨이 안 읽히며 크기의 뜻을 모르고 내 포트폴리오가 어디 있는지 알 수 없다.
- 개선안:
  - 카드: `section`(D-2와 같은 클래스), H2 「리스크-수익률」, 부제 `text-sm text-muted-foreground`: `{기간} 월별 수익률 기준 · 가로: 변동성(연간), 세로: 연환산 수익률(CAGR) · 버블 크기: 비중이 클수록 큼`. 아이콘 제거.
  - 축 눈금(순수 함수로 분리, 테스트 가능): 축 범위를 5%p 단위 위로 올림(데이터 최대 × 1.25 → 5의 배수). 각 축의 `tickAmount = max / step`. step은 5%p, 최대가 40%를 넘으면 10%p.
    - x(변동성): min `0`. 라벨 `${value}%`(소수 없음, 5%p 단위라 정수).
    - y(CAGR): 최솟값이 0 이상이면 min `0`, 음수가 있으면 `-올림(|최솟값| × 1.25, step)`. 라벨은 `formatAxisPercent`(`+5%`·`0%`·`-5%`)로 y축 부호를 다른 차트와 같게.
    - 값은 소수 한 자리까지 툴팁에서 정확히 보인다(축은 눈금만).
  - 버블: 채움은 연하게(`fill.opacity 0.25`) + 같은 색 2px 테두리(`stroke`), 라벨은 `readCssColor('--foreground', …)` 색 12px `font-medium`. 이렇게 하면 라벨 대비는 어두운 글자 대 연한 바탕이 된다(foreground 대 25% 틴트 흰 배경, 대비 10:1 이상, 계산값 추정).
  - 색: 자산 점은 백테스트 파이 팔레트(`PIE_COLOR_KEYS`, `portfolioBuilderModel.ts`)에서 **sky-600을 뺀** 순서(orange-600, purple-700, cyan-700, amber-700, pink-700, lime-700, blue-900, stone-500, fuchsia-500)로 `twColor`를 거친다(종목 10개 상한). 이유: sky-600은 차트·백테스트에서 "내 포트폴리오"의 색이다. 순서는 비중 큰 순(`sortByWeightDesc`)으로 고정해 목록 칩과 맞춘다. 포트폴리오 점은 `sky-600`.
  - 포트폴리오 점(결정 4): 저장 지표 `cagr`·`volatility`가 계산돼 있으면(`notComputed` 아님) 라벨 「내 포트폴리오」, 크기는 비중 100%로 가장 크게. 옛 데이터면 점을 넣지 않고 종목 점만 보인다(안내 문구는 두지 않는다).
  - 크기: `z`는 비중에 단조 증가하게 두고(현재 `√√비중` 유지 가능) 부제로 의미를 밝힌다. 반지름이 `minBubbleRadius`~최대로 선형 보간되는지는 Apex 동작이라 구현자가 확인한다(가설, 확인 필요 3).
  - 툴팁(`custom`): `bg-card border border-border rounded-lg p-3`, 래퍼에 `APEX_TOOLTIP_RESET_CLASS`. 행: 티커(`font-medium`), `비중 60%`, `연환산 수익률 +13.90%`(`formatSignedPercent`), `변동성(연간) 14.75%`. 값 글자 `text-foreground`. 티커는 `escapeHtml`.
  - `toolbar: { show: false }`, `zoom: { enabled: false }`.
  - 접근성: `chart.accessibility.description`: 「리스크-수익률 버블 차트. VTI 비중 60%, 연환산 수익률 +13.90%, 변동성 14.75%. …」, 그리고 접는 「표로 보기」(`Collapsible`, 백테스트와 같은 버튼): 열 `종목 / 비중 / 연환산 수익률 / 변동성`(행: 비중 큰 순, 마지막에 내 포트폴리오). `BenchmarkReturnTable`과 같은 표 클래스를 쓰거나 같은 마크업을 따른다.
  - 높이: `h-80 md:h-96 w-full`, 로딩·오류·빈 상태도 같은 높이. 데이터가 없으면(`monthlyPortfolioData`가 비어 있음) 지금은 NaN/Infinity가 축을 만든다(추정). 그때는 「공통으로 사용할 월별 가격 데이터가 없습니다」(백테스트 문구).
  - 375px: 버블 반지름 상한 때문에 가로가 좁으면 겹친다(추정). x축 min/max를 줄이지 않는다. 겹치면 툴팁·표로 읽는다.
- 구현 난이도: 컴포넌트 구조 변경 + 순수 함수 추가(축 계산·표 행)

### D-4. 상세의 로딩·오류·없는 포트폴리오 — 우선순위 중간

> **반영(2026-11-02).** 상태별 표대로 스켈레톤·「불러오지 못했습니다」+다시 시도·「찾을 수 없습니다」+목록 링크(게스트면 자동 삭제 문장)·월별 오류 카드를 나눴다. 브라우저에서 재현한 것은 정상 상태뿐이다.

- 위치: `$id.tsx` 256~276행
- 문제 (코드 확인): 로딩은 가운데 「로딩 중...」 텍스트(`text-lg text-muted-foreground`). 오류와 「포트폴리오 없음」(`portfolioData`가 null: 없는 id, 남의 포트폴리오, 삭제됨)이 같은 문구 「포트폴리오를 불러오는데 실패했습니다.」(`text-destructive`)다. 다시 시도 버튼도 목록으로 가는 길도 없다. 게스트가 하루 뒤 삭제된 뒤 북마크로 들어오면 "실패"로 읽힌다.
- 개선안: 상태별 표(3절 상태 표). 모두 `PageContainer` 안, Home 오류 카드 형식(`rounded-xl border border-border bg-card p-6`, 안쪽 `role="alert"` 박스 `rounded-lg border border-destructive/20`).
- 구현 난이도: 컴포넌트 구조 변경

### D-5. 그 외 낮음

- **L-5(낮음)** 목록 「총 n개」를 부제 옆으로. 카드 `hover:border-ring/50` 외에 키보드 포커스 링은 `has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring`(Home과 같음)로.
- **D-6(낮음)** 상세 H1 `font-bold` → `font-medium`(목록·Home·백테스트와 같음). 시장 분석 H1도 `font-bold`(`market/index.tsx` 49행)이므로 H1 굵기는 한 번에 정리할지 결정 5.
- **D-7(낮음)** 같은 화면 용어 통일: 「총 수익률」「자산 가치」「연평균 수익률」은 D-2의 이름으로 바뀌면 사라진다.
- (코드 확인) `$id.tsx`가 `DollarSign`·`Target`·`Activity`·`Calendar`·`RefreshCw` 아이콘과 `text-blue-600`·`text-purple-600`·`text-orange-600`을 쓴다. 의미색(`design-check` 대상 아님)이라 검사는 통과하지만 D-2에서 아이콘을 모두 걷으므로 함께 사라진다.
- 공유 제안(추가 제안): Home의 `RETURN_DIRECTION_STYLE`(방향 색·아이콘)과 목록의 칩·`dl`을 공용 컴포넌트로 추출하면 Home·목록·상세가 같은 코드를 쓴다. 이번 범위는 아니다.

## 상태별 표

| 화면 | 상태 | 표시 |
|---|---|---|
| 목록 | 로딩 | `role="status"` 스켈레톤(`h-24 rounded-xl bg-muted animate-pulse motion-reduce:animate-none`), sr-only 「포트폴리오를 불러오는 중입니다」 |
| 목록 | 빈 | H2 「아직 저장한 포트폴리오가 없어요」 + 한 줄 설명, 머리 「포트폴리오 만들기」 버튼 |
| 목록 | 오류 | 현재 카드 유지(`role="alert"`, 다시 시도) |
| 목록 | 카드의 지표 없음 | `-`, sr-only 「계산된 값이 없습니다」(`portfolioMetricsDisplay().missing`) |
| 상세 | 로딩 | 페이지 스켈레톤: 머리 막대 + 타일 6개 자리 + 차트 자리(`h-96 md:h-[28rem]`), `role="status"`, sr-only 「포트폴리오를 불러오는 중입니다」 |
| 상세 | 없는 포트폴리오(`data === null`) | H2 「포트폴리오를 찾을 수 없습니다」 + 「삭제되었거나 접근할 수 없는 포트폴리오입니다. 게스트 계정은 생성한 뒤 하루가 지나면 자동 삭제됩니다.」(게스트일 때만 뒷 문장) + `Button asChild` 「내 포트폴리오로」 |
| 상세 | 불러오기 오류(`isError`) | H2 「포트폴리오를 불러오지 못했습니다」 + 「잠시 후 다시 시도해 주세요.」 + 「다시 시도」(`refetch`), `role="alert"` |
| 상세 | 월별 가격 로딩 | 차트·버블 자리에 같은 높이의 스켈레톤(sr-only 「수익률을 계산하는 중입니다」). 1970 점 폴백 삭제 |
| 상세 | 월별 가격 오류 | 차트·버블 자리에 Home 오류 카드(「수익률 데이터를 불러오지 못했습니다」 + 「다시 시도」), 지표 타일은 저장값이라 그대로 보임 |
| 상세 | 벤치마크 로딩 / 오류 | 차트 아래 「벤치마크를 불러오는 중입니다.」 / `text-red-700` `role="alert"` 「벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.」(백테스트와 같음) |
| 상세 | 옛 포트폴리오(지표 미저장) | 값 `-` + `role="note"` 한 줄(D-2). 버블에는 포트폴리오 점 없음 |
| 상세 | 종목 없음(`assets.length === 0`) | 차트·버블 자리에 「구성 종목이 없습니다」(`role="status"`). 저장 스키마상 1개 이상이라 드묾 |

## 예시 표 (테스트로 옮길 수 있는 입력 → 기대 출력)

| 대상 | 입력 | 기대 출력 |
|---|---|---|
| 목록 지표(기존 `portfolioMetricsDisplay`) | `{ totalReturn: 371.37, finalAmount: 47136.96 }` | 금액 `$47,136.96`, 수익률 `+371.37%`, 방향 up |
| 〃 | `{ totalReturn: -5.614, finalAmount: 9438.6 }` | `$9,438.60`, `-5.61%`, down |
| 〃 | `{ totalReturn: 0, finalAmount: 0 }` | `-`, `-`, none |
| 초기 금액 | `10000` | `초기 $10,000.00`(`$ 10,000` 불가) |
| 기간 | 시작 2011-01-01, 종료 2026-10-01 | `2011.01 ~ 2026.10` |
| 변동성 텍스트(신규) | `volatility: 0.1234` | `12.34%` |
| 〃 | `cagr·mdd·volatility·sharpRatio` 모두 0 | `notComputed`, 네 값 모두 `-` |
| 샤프(결정 2에 따름) | `0.8104` | 2자리면 `0.81`, 3자리면 `0.810`. 목록·상세·백테스트가 같아야 함 |
| 버블 축 상한(신규 순수 함수) | 데이터 최대 14.7, step 5 | 20 (14.7×1.25=18.4 → 5의 배수 올림) |
| 〃 | 19.9 | 25 (24.9 → 25) |
| 〃 | 최대 0 | 5(최소 한 칸) |
| 〃 | 음수 최솟값 −3.2 | min −5 (3.2×1.25=4 → 5의 배수 올림, 부호 반영) |
| 버블 툴팁 | 티커 `VTI`, 비중 0.6, 수익률 13.9, 변동성 14.75 | `VTI` / `비중 60%` / `연환산 수익률 +13.90%` / `변동성(연간) 14.75%` |
| 버블 정합성 | 종목 1개 100%인 포트폴리오 | 포트폴리오 점이 자산 점과 같은 (변동성, CAGR). `annualizedReturnAndRisk`와 `calculateMonthlyPortfolioMetrics`가 같은 규칙인지 확인 |
| 차트 계열 | 포트폴리오 이름 `3펀드 포트폴리오` | 범례 `3펀드 포트폴리오`(실선 sky-600), `VTI (벤치마크)`(점선), `QQQ (벤치마크)`(점선). `Portfolio`·red·green 없음 |

## 3. implementer에게 넘길 작업 목록 (파일 단위, 서로 겹치지 않음)

| 묶음 | 파일 | 내용 | 항목 |
|---|---|---|---|
| A. 목록 카드 | `src/components/portfolio/portfolioListItem.tsx` | 구조(넘침 해소), Home 모델 함수로 지표·칩·기간, 버튼 모양·aria-label, stretched link, 메타 줄 | L-1, L-2, L-3 |
| B. 삭제 대화상자 | `src/components/dialog/deletePortfolioDialog.tsx` | `name` prop, 문구 | L-3 |
| C. 목록 컨테이너·머리 | `src/components/portfolio/portfolioList.tsx`, `src/routes/_authenticated/portfolio/index.tsx` | 머리(만들기 버튼), `ul`/H2, 로딩 스켈레톤, 빈·오류 상태, 게스트 안내(결정 3) | L-4 |
| D. 공유 추출 (E·F보다 먼저) | `src/components/backtesting/backtestingChartModel.ts`, `src/components/backtesting/portfolioMetrics.tsx`, 신규 `src/components/metricTile.tsx`(경로는 구현자 판단) | 결과 차트 옵션 빌더 함수를 `backtestingChartModel.ts`로 추출해 `portfolioMetrics.tsx`가 호출, `MetricTile` 추출(`dd`에 `min-w-0 break-words`). 백테스트의 화면·동작은 바뀌지 않아야 함(회귀 테스트 `portfolioMetrics.test.tsx`) | D-1, D-2 |
| E. 상세 페이지 | `src/routes/_authenticated/portfolio/$id.tsx`, `src/components/portfolio/portfolioDetailModel.ts`(+ 테스트 `portfolioDetailModel.test.ts`) | 머리·메타·칩·이동 링크, 6타일, 차트 섹션(D 결과 사용), 상태 표, `getChartOptions` 삭제 | D-1, D-2, D-4, D-6 |
| F. 버블 차트 | `src/components/riskBubbleCard.tsx`, 신규 `src/components/riskBubbleModel.ts`(+ 테스트) | 축 계산·툴팁·표·색·포트폴리오 점·접근성·높이 | D-3 |
| G. (결정 2) 샤프 자릿수 | `src/components/backtesting/portfolioMetrics.tsx`의 `sharpRatio.toFixed(3)`, `portfolioDetailModel.ts`, 해당 테스트 | 결정이 2자리로 나면 D 이후에 같은 파일을 다시 건드리므로 D에 합친다 | D-2 |

순서: D → E·F 병렬. A·B·C는 독립이라 언제든 병렬. D·E가 같은 `portfolioMetrics.tsx`/`portfolioDetailModel.ts`를 두 묶음에서 만지지 않도록 위처럼 나눴다(`portfolioDetailModel.ts`는 E만).

디자인 규칙 검사(`node scripts/design-check.mjs --all`): `bg-white`·`text-gray-*` 같은 무채색 하드코딩과 `style={{}}` 금지. 툴팁 HTML 문자열의 `style="..."`는 검사 대상이 아니지만 새 코드에는 쓰지 않는다(클래스 사용). 차트 색은 `twColor`/`readCssColor`만. 버블 팔레트 키는 `twColor`에 이미 있다(`research.md`·`resource.ts`; 키가 없으면 `#000000`이므로 구현 뒤 한 번 확인).

## 4. 사용자 결정이 필요한 지점

> **결정(2026-11-02, 사용자).** 1 → (a) 공용으로 추출. 2 → (a) 2자리로 통일. 3 → 둔다. 4 → (a) 포트폴리오 점을 더한다. 5 → 상세에도 삭제를 둔다(권장안과 다름. 삭제 후 목록으로 이동하는 흐름이 필요하다). 5의 H1 굵기는 이후 사용자가 통일을 골라 상세·시장 분석 H1을 `font-medium`으로 맞췄다(2026-11-02, 모든 페이지 H1이 `text-3xl font-medium`; 로그인·404는 별도 크기). 6 → (a) 저장값 그대로.

1. **공유 방식(D-1·D-2)**: (a) 결과 차트 옵션과 `MetricTile`을 공유 함수·컴포넌트로 추출해 백테스트와 상세가 같이 쓴다(권장: 규칙이 한 곳, 대신 완료된 백테스트 파일을 한 번 다시 건드림, 회귀 테스트로 보호) / (b) 상세에 복사해 둔다(백테스트는 안전, 대신 규칙이 두 군데에 있어 다시 어긋날 위험).
2. **샤프 비율 자릿수**: 지금 상세 `0.81`, 백테스트 `0.810`. (a) 2자리로 통일(권장: 일반 표기, 상세는 변경 없음, 백테스트 한 줄·테스트 변경) / (b) 3자리로 통일(백테스트 유지, 상세 변경).
3. **목록의 게스트 안내**: 저장한 포트폴리오가 하루 뒤 삭제되는 안내를 목록 머리 아래에도 둘지(권장: 둔다, 목록이 바로 그 저장물을 보는 화면. Home과 같은 `role="note"` 문구) / Home·백테스트 안내로 충분하다고 보고 두지 않는다.
4. **버블 차트의 포트폴리오 점**: (a) 저장 지표(CAGR·변동성)로 「내 포트폴리오」 점을 더한다(권장: 분산 효과가 한눈에 보임. 옛 데이터는 점 없음) / (b) 지금처럼 종목만. (a)는 확인 필요 4의 정합성 테스트가 있어야 한다.
5. **상세에서 삭제를 제공할지**: 지금은 목록에서만 삭제한다. 제안은 상세에 「수정」만 두고 삭제는 목록 전용으로 둔다(삭제 후 이동 흐름이 필요 없고 실수가 줄어듦). 상세에도 삭제를 둘지 결정. H1 굵기(`font-bold`)를 시장 분석까지 함께 `font-medium`으로 맞출지도 같이 결정.
6. **지표 출처(확인 필요 1과 연결)**: 상세 타일을 (a) 저장값 그대로(권장: 저장 시점 스냅샷이고 현재 코드와 같음) / (b) 차트와 같이 월별 시뮬레이션으로 즉시 계산(옛 포트폴리오도 값이 채워지고 타일·차트·버블이 항상 일치, 대신 저장 지표 컬럼은 상세에서 안 쓰게 됨) / (c) 저장값 + 값이 없을 때만 계산.

## 5. 확인이 필요한 사항 (디자이너가 결정할 수 없는 것)

1. **저장 지표와 차트의 일치(데이터·계산)**: 상단 타일은 저장값(`portfolioData.metrics`), 차트와 버블은 현재 가격 데이터로 다시 계산한 값이다. 이번 관찰에서는 차트 끝(포트폴리오 약 +370%)과 타일 `+371.37%`가 맞아 보인다(스크린샷 눈대중, 확인 불가한 정밀도). 과거 월 데이터가 수정되거나 `adj_close` 보정이 일어나면 어긋날 수 있다(추정). 결정 6.
2. **옛 포트폴리오의 기간(데이터)**: 2026-11-02 이전에 시작일 입력값(예 2000-01)으로 저장한 포트폴리오는 상세의 `setting.startDate`가 실제 계산 시작 달(2011-01)과 다르다(저장 시 실제 시작 달로 저장하도록 바꾼 것은 그 날짜 이후, `backtesting.md` 결정 2 후속). 머리의 `기간`과 벤치마크 0% 기준이 실제와 어긋날 수 있다. 머리 기간을 시뮬레이션 첫 달로 보여 줄지(차트 로드 후), 저장값을 그대로 보일지는 데이터 정책이다. 이 계정은 새로 저장한 것이라 관찰하지 못했다.
3. **버블 반지름(가설)**: Apex 5.x에서 `z`가 `minBubbleRadius`~`maxBubbleRadius`로 어떻게 매핑되는지(선형·면적)를 코드로 확인하지 않았다. 부제 문구 「크기: 비중이 클수록 큼」은 단조 증가만 말하므로 안전하다. 정확한 비례를 약속하려면 구현 후 측정이 필요하다.
4. **포트폴리오 점의 정합성(계산)**: 저장 지표의 변동성·CAGR(`calculateMonthlyPortfolioMetrics`)과 자산 점(`annualizedReturnAndRisk`)이 같은 규칙인지 코드 주석은 「백테스트 지표와 같은 규칙」이라고만 한다. 종목 1개 100% 포트폴리오로 두 값이 같은지 구현 시 테스트로 확인한다(예시 표).
5. **시간대(가설)**: D-1-6의 한 달 앞당김은 미국 시간대 브라우저에서만 나타날 수 있다. 서버·KST 환경이라 개발 서버에서는 재현되지 않는다. 공유 옵션이 `datetimeUTC: true`라 해결되지만 확인은 하지 못했다.
6. **직접 보지 못한 화면**: 삭제 대화상자와 포커스 이동(삭제 직후 카드가 사라지며 포커스가 어디로 가는지, 추정), 목록의 빈·오류·로딩, 상세의 로딩·오류·없음, 375px 상세의 차트·버블 구간(스크린샷은 상단만), 키보드 포커스 링, 터치에서의 툴팁, Apex 툴바가 줌 비활성에서 정말 사라지는지. 구현 후 브라우저에서 확인한다.
7. **개발용 요소**: 스크린샷 오른쪽 아래 원형 TanStack 로고는 devtools라 배포본에는 없다(`done.md`, `research.md`). 점검에서 제외했다.

## 6. 검증 체크리스트

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| L1 | 목록이 395px·360px에서 넘치지 않고 「수정」「삭제」가 카드 안에 보인다 | 브라우저 폭 395·360·1024, `main.scrollWidth <= main.clientWidth` | 두 폭에서 가로 스크롤 없음, 두 버튼의 `getBoundingClientRect().right`가 카드 `right` 이하 |
| L2 | 종목 10개·공백 없는 긴 이름·긴 설명 카드도 넘치지 않는다 | 데이터가 없으면 단위 테스트 또는 개발자 도구에서 텍스트 치환 | 360px에서 넘침 0, 칩이 줄바꿈 |
| L3 | 카드에 최종 평가액·누적 수익률·기간·칩이 Home과 같은 표기로 보인다 | 예시 표 입력으로 단위 테스트(`portfolioListModel` 재사용), 브라우저 육안 | `$47,136.96`, `+371.37%`(green-700 + 화살표), `2011.01 ~ 2026.10`, `$ 10,000` 없음 |
| L4 | 「수정」「삭제」가 번개 아이콘·분홍 배경을 쓰지 않고 이름이 있는 접근성 이름을 가진다 | `grep -n "Zap\|variant=\"destructive\"" src/components/portfolio`, 접근성 트리 | grep 0건, 버튼 이름 `3펀드 포트폴리오 수정`/`삭제` |
| L5 | 삭제 대화상자에 포트폴리오 이름과 되돌릴 수 없음이 있다 | 브라우저에서 삭제 클릭, 컴포넌트 테스트 | 설명에 이름 포함, 취소·삭제 키보드 동작 |
| L6 | 머리에 「포트폴리오 만들기」가 있고 눌러 `/backtesting`로 간다 | 브라우저, 키보드 Tab | 목록·빈 상태 모두 노출, 375px에서 `w-full` |
| L7 | 목록의 제목 구조가 H1 → H2다 | 접근성 트리 또는 `document.querySelectorAll('h1,h2,h3')` | H3 없음, 카드 이름이 H2 |
| L8 | 로딩에 스켈레톤이 있고 빈·오류가 화면에 보인다 | 쿼리 지연·실패·빈 목록으로 확인 | `role="status"`·`role="alert"` 각각 노출 |
| L9 | (결정 3이 둔다일 때) 게스트 계정에서만 안내가 보인다 | 게스트·일반 계정 비교 | 게스트 `role="note"` 노출, 일반 계정 없음, hydration 경고 없음 |
| D1 | 차트의 포트폴리오는 sky-600 실선, 벤치마크는 점선, red·green 계열 없음 | `grep -n "red-500\|green-500" src/routes/_authenticated/portfolio`, 브라우저 | grep 0건, 범례에 `3펀드 포트폴리오`·`VTI (벤치마크)`·`QQQ (벤치마크)` |
| D2 | 툴바·줌이 없고 y축 `+500%`/`0%` 형식, 0% 기준선, x축 `yyyy-MM`, 줄무늬 없음 | 브라우저 1024, 코드 `toolbar` | 툴바 숨김, 축 라벨이 `formatAxisPercent` 결과, 줄무늬 없음 |
| D3 | 툴팁이 호버한 월·부호·값 내림차순·`rounded-lg`, Apex 기본 상자가 비치지 않는다 | 호버 3개 월, 코드 `APEX_TOOLTIP_RESET_CLASS` | 값 `+371.37%`식, 모서리 밖 검은 배경 없음 |
| D4 | 카드에 H2 「누적 수익률」, 기간·가정 부제 2줄, 표로 보기가 있다 | 접근성 트리, 육안 | 문구가 백테스트 결과와 같음(리밸런싱 주기만 다름), 표 열 3개 |
| D5 | 데이터 로딩 중 1970 점이 없고 스켈레톤이다 | 네트워크 지연, 코드 `x: 0` grep | `grep -n "x: 0" $id.tsx` 0건, 같은 높이 스켈레톤 |
| D6 | 월별 데이터 오류와 벤치마크 오류가 각각 표시된다 | 요청 차단 | 월별 오류는 카드, 벤치마크 오류는 `text-red-700` 한 줄 |
| D7 | 머리에 목록 이동 링크, 「수정」 버튼, 구성 칩, 기간·주기·초기 금액·생성일이 있다 | 브라우저 1024·375 | 링크 `/portfolio`, 수정 `/backtesting?id=…`, 칩 `VTI 60%…`, 날짜 `yyyy.MM.dd`·`yyyy.MM ~ yyyy.MM` |
| D8 | 지표 타일 6개가 백테스트와 같은 이름·순서·설명이다 | 두 화면 비교, `grep` 용어 | `총 수익률`·`자산 가치`·`연평균 수익률` 0건, MDD `text-foreground`, 샤프 자릿수 결정 2대로 |
| D9 | 옛 포트폴리오에 `-`와 안내 한 줄이 있다 | `savedMetricsDisplay` 테스트(모든 값 0) | 네 값 `-`, `role="note"` 1개 |
| D10 | 375px 상세에서 제목이 어색하게 쪼개지지 않고 가로 넘침이 없다 | 브라우저 375, 360 | `main.scrollWidth <= clientWidth`, 타일 값이 줄바꿈될 뿐 잘리지 않음 |
| D11 | 버블 차트 눈금이 5%p 단위 정수이고 라벨이 읽힌다 | 예시 표의 축 함수 단위 테스트, 브라우저 | 눈금 `0% 5% 10% 15% 20%`, 어색한 소수 눈금 없음 |
| D12 | 버블 라벨 대비가 4.5:1 이상이다 | 브라우저 색 측정 또는 계산 | 라벨 foreground 대 버블 배경 대비 4.5:1 이상 |
| D13 | 버블 부제가 가로·세로·크기를 설명하고 포트폴리오 점이 있다(결정 4 (a)) | 육안, 단위 테스트 | 부제 문구, 「내 포트폴리오」 점(옛 데이터는 없음) |
| D14 | 버블 툴팁·표·`accessibility.description`이 있다 | 호버, 접근성 트리, 표로 보기 | 툴팁 `+13.90%` 형식, 표 열 4개, 툴바 없음 |
| D15 | 상세 제목 구조가 H1 → H2(성과 지표·누적 수익률·리스크-수익률)다 | 접근성 트리 | H2 3개, `CardTitle` 제목 없음 |
| D16 | 없는 id·오류·로딩이 서로 다른 화면이다 | `/portfolio/없는id` 접속, 요청 실패 | 「찾을 수 없습니다」+ 목록 링크 / 「불러오지 못했습니다」+ 다시 시도 / 스켈레톤 |
| G1 | 백테스트 화면이 그대로다(D 묶음 회귀) | `pnpm check`(`portfolioMetrics.test.tsx`·`backtestingChartModel` 테스트) | 모두 통과, 백테스트 차트·타일 모양 변화 없음 |
| G2 | Home 목록·비교 차트가 그대로다 | Home 브라우저, `git diff --stat src/components/home` | home 파일 변경 0 또는 import만 |
| G3 | 디자인 규칙 검사와 전체 점검을 통과한다 | `node scripts/design-check.mjs --all`, `pnpm check` | 위반 0, 테스트 통과 |
| G4 | 콘솔 오류·hydration 경고가 없다 | 개발 서버 콘솔 | 목록·상세 모두 0건 |
| G5 | 탭 제목이 그대로 정상이다 | 브라우저 | `내 포트폴리오 | …`, `3펀드 포트폴리오 | …` |

## 7. 갱신할 문서 문장 (구현 뒤)

| 문서 | 문장 |
|---|---|
| `docs/design/home.md` M-3 | 「목록 화면(`/portfolio`)의 카드도 같은 모델 함수로 최종 평가액·누적 수익률을 보인다」 |
| `docs/design/backtesting.md` 결정 11 | 「지표 타일(`MetricTile`)은 포트폴리오 상세와 공유한다」(결정 1이 (a)일 때) |
| `docs/research.md` 스타일 시스템·차트 | 「포트폴리오 상세의 차트는 백테스트 결과 차트와 같은 옵션 빌더를 쓴다」, 「버블 차트 축은 5%p 단위, 라벨은 `--foreground`」 |
| `docs/done.md` | 목록·상세 디자인 명세 반영 항목 |
