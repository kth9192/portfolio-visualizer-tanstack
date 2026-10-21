# 02. designer 명세 — M-3 내 포트폴리오 목록의 표기 일관성

- 작성: designer / 2026-10-21
- 기준 커밋: `2902718`
- 범위: `src/components/home/portfolioList.tsx`의 **목록 분기**(옛 62~129행)와 그 순수 함수. 로딩·오류·빈 상태 분기는 바꾸지 않는다.
- 표시 규칙: (코드 확인) 소스를 읽어 확인, (계산값) 계산, (추정) 코드로만 짐작, (가설) 브라우저·라이브러리 동작 미확인. 브라우저는 보지 않았다.

## 1. 요약

1. **MDD·CAGR은 노출하지 않는다. 누적 수익률만 노출한다.** 저장 시 `cagr`·`mdd`·`volatility`·`sharpRatio`를 항상 0으로 보낸다(`backtesting/index.tsx` 195~202행, 코드 확인). 화면에 쓰려던 "저장 당시 계산값"조차 없다. MDD를 보이면 모든 포트폴리오가 "0.00%"(낙폭 없음)로 읽혀 거짓 정보가 된다. `totalReturn`은 같은 곳에서 `cumulativeReturnsPercent`(퍼센트 단위)로 저장하므로 단위 변환 없이 `formatSignedPercent`에 그대로 넣는다. 차이 A·B는 이 결정으로 이번 범위에서 피한다.
2. **행은 H-5 추천 포트폴리오 행과 같은 방식으로 맞춘다.** 이름 stretched link(`after:absolute after:inset-0`) + 행 hover/포커스 링 + 오른쪽 `ArrowRight`, 티커는 칩 `VTI 60%`(`formatWeightPercent` 재사용), 툴팁과 `useGetEtfInfos` 제거, `{n}개의 자산` 삭제. 숫자 쪽은 `dl`로 "최종 평가액"·"누적 수익률" 라벨을 붙이고, 해석에 필요한 맥락(초기 금액, 기간)을 한 줄씩 보탠다.
3. **카드 반경은 코드를 바꾸지 않고 문서를 바로잡는 b3를 추천한다.** `rounded-xl`(28px)은 `ui/card.tsx`·dialog·popover를 포함해 15개 파일 35곳의 앱 전체 관행이고, Home의 안쪽 요소는 `rounded-lg`(20px)다. 실제 규칙은 "컨테이너 카드 xl / 카드 안 요소 lg"이며 research.md 문장이 틀렸다. b1은 Home만 20px이 되어 다른 페이지(백테스트·포트폴리오 상세)와 어긋난다.

## 2. 코드로 확인한 현재 상태

| # | 항목 | 내용 | 출처 |
|---|---|---|---|
| S1 | 목록 분기 | `div(rounded-xl p-6 gap-6)` > `h2`(중복 리터럴) + `ol.gap-4` > `li`(`border-y first:border-t-0 last:border-b-0 py-2`). `li` = 좌(이름 `Link underline text-lg` + 설명 `text-sm muted`) + 우(평가액 `font-medium`, `{n}개의 자산` `text-sm`, 티커 `ul` `[ VTI ]` + `CustomTooltip`) | `portfolioList.tsx` 62~129 |
| S2 | 숫자 라벨 | 라벨 없음. 평가액은 `formatUsd`(H-2) | 86행 |
| S3 | 툴팁 | 트리거 `span`에 `tabIndex` 없음(키보드 불가). 본문의 `holdings.map(h=>h.name)`는 배열을 그대로 렌더해 이름이 공백 없이 붙는다 | 92~124행, `customTooltip.tsx` |
| S4 | `useGetEtfInfos` | `portfolioList.tsx`·`trendList.tsx`·`portfolioBuilder.tsx` 3곳이 호출. 툴팁을 없애면 Home에서는 `trendList` 하나만 남아 요청 수는 같다 | grep, (추정: 같은 쿼리 키라 중복 제거됨) |
| S5 | 저장되는 metrics | `totalReturn = lastItem.cumulativeReturnsPercent`(**퍼센트**, `usePortfolioSimulationMonthly.ts` 126행 `cumulativeReturn*100`), `finalAmount = lastItem.portfolioValue`(USD), `cagr/mdd/volatility/sharpRatio = 0` 고정. `portfolioMetrics.tsx`가 `setValue('metrics')`로 올리는 CAGR·MDD 값은 저장 경로에서 쓰이지 않는다 | `backtesting/index.tsx` 178~204, `portfolioMetrics.tsx` 229 |
| S6 | 읽는 쪽의 `null` 처리 | 서버가 DB의 `null`을 `0`으로 바꾼다(`total_return?.toNumber() ?? 0`, `final_amount ... ?? 0`). 즉 "metrics가 비어 있음"과 "수익률 0%"를 DTO에서 구분할 수 없다. 단, 실제 평가액이 0이 되는 포트폴리오는 -100%뿐이므로 `totalReturn===0 && finalAmount===0`이면 비어 있다고 본다 | `portfolioService.server.ts` 64~75 |
| S7 | 단위표 (차이 A) | `totalReturn`: 퍼센트(12.34 = 12.34%). `cagr`: 비율(0.1234)이며 `portfolioMetrics.tsx` 441행이 `*100`. `mdd`: 음수 비율(-0.25)이며 462행이 `*100`. `volatility`: 비율, 487행이 `*100`. `finalAmount`: USD. **상세 페이지(`$id.tsx` 309·344행)는 `cagr`·`mdd`를 `*100` 없이 `%`만 붙여 출력**한다(저장값이 0이라 지금은 "0%"로 가려져 있을 뿐) | 코드 확인 |
| S8 | 계산 정확성 (차이 B) | plan.md「계산 버그」: CAGR 기간이 `differenceInYears` 내림, 변동성 `√252`(월간이면 `√12`), Sharpe 연동. `totalReturn`은 이 목록에 없다. 단 시뮬레이션이 `usePortfolioSimulationMonthly`와 `backtestCalculator.ts`에 이중 구현인 점은 plan.md「시뮬레이션 단일화」에 별도 기록돼 있다 | plan.md 39~52 |
| S9 | 반경 (차이 C) | 토큰 `--radius-lg: 20px`, `--radius-xl: 28px`(`styles.css` 133~134, 코드 확인). `rounded-xl` 사용 35곳/15개 파일: `ui/card.tsx` 15행(Card 자체), `ui/dialog.tsx`, `ui/popover.tsx`, `backtesting/*`, `portfolio/*`, `routes/.../backtesting/index.tsx`, Home 4곳(`index.tsx` 22, `portfolioPresets.tsx` 16, `portfolioList.tsx` 33·43·63·132). Home 안쪽 요소(행, 트렌드 카드, 오류 박스)는 `rounded-lg` | grep |
| S10 | 이전 결정 | decisions.md H-4 10항: "내 포트폴리오 카드 네 상태 모두 `rounded-xl`로 맞춘다. `rounded-lg` 통일은 M-3/확인 사항 12로 미룬다." | decisions.md 77 |
| S11 | 정렬 | `getPortfolios`에 `orderBy` 없음 → 목록 순서는 DB 반환 순서(추정: 생성순에 가까우나 보장 없음). 이번 범위 밖 | `portfolioService.server.ts` 90~99 |
| S12 | 저장 후 이동 | 저장하면 `/portfolio`로 이동한다(Home 아님) | `backtesting/index.tsx` 207 |

## 3. 결정 지점

### (a) 성과 지표 노출

| 안 | 내용 | 장점 | 단점·위험 |
|---|---|---|---|
| a1 | 없음 (평가액만 + 라벨) | 위험 0 | 평가액만으로는 좋은지 나쁜지 모른다. 초기 금액을 모르면 숫자를 해석할 수 없다 |
| **a2 (추천)** | **누적 수익률만** (+ 초기 금액, 기간 맥락) | 저장값이 실제 계산값이고 단위 변환이 없다. 상세 페이지 "총 수익률"과 같은 값이라 목록→상세 숫자가 일치한다 | 낙폭(위험)은 보이지 않는다 |
| a3 | 수익률 + 최대 낙폭 | 위험까지 한눈에 | **저장값 `mdd`가 항상 0**(S5). "0.00%"로 나가 거짓이다. 막으려면 저장 로직(`handleSave`)을 고쳐야 하고 그것은 로직 변경이다. 이미 저장된 포트폴리오는 재계산되지 않는다 |
| a4 | 수익률 + CAGR | 기간이 다른 포트폴리오 비교 가능 | a3와 같은 문제(저장 0) + 차이 B(정수 연도) |

추천 이유: 위 표의 a3·a4는 데이터 자체가 틀렸으므로 화면 설계로 해결되지 않는다. 사용자가 a3를 원하면 먼저 (1) 저장 로직이 실제 값을 보내게 하고, (2) plan.md「계산 버그」를 고치고, (3) 기존 저장분의 처리(전부 0)를 정한 뒤에 다시 명세한다. **이번 구현에서 `mdd`·`cagr`·`volatility`·`sharpRatio`를 읽는 코드를 0줄로 유지한다**(체크리스트 A1).

단위 변환 규칙(미래 확장용, 이번에는 구현하지 않음): 수익률은 그대로, CAGR·MDD·변동성은 `value*100` 후 `formatSignedPercent`. 이 규칙은 코드에 넣지 않고 이 문서와 순수 함수 주석에만 둔다.

### (b) 카드 반경 (확인 사항 12)

| 안 | 코드 변경 | 이번 목록 분기 | 회귀 범위 | 평가 |
|---|---|---|---|---|
| b1 | Home 카드만 `rounded-xl`→`rounded-lg` | `portfolioList.tsx` 33·43·63·132(4곳 중 63만 목록 분기), `portfolioPresets.tsx` 16(H-5), `routes/_authenticated/index.tsx` 22(H-3) | Home 한 페이지. 단 H-4 분기 3줄·H-5 파일·H-3 래퍼를 건드려 그 명세의 "diff 0" 회귀 항목이 깨진다(아래 예외 표기). 카드가 20px이 되어 백테스트·포트폴리오 상세(28px)와 페이지 사이 불일치 | 비추천 |
| b2 | 앱 전체 `rounded-lg` (`ui/card.tsx` 포함) | `ui/card.tsx`·`dialog`·`popover` + 12개 파일 35곳 | 전 페이지·모달. "ui/* 수정 금지" 해제가 필요 | 비추천(별도 작업) |
| **b3 (추천)** | **없음. research.md 문장을 실제 규칙으로 정정** | 목록 분기 `rounded-xl` 유지 | 코드 diff 0 | 추천 |
| b4 | Home 컨테이너를 `ui/Card`로 교체 | Card는 `py-4 gap-4 text-sm`를 가져와 H-4 높이 측정(125px)이 깨진다 | 큼 | 비추천 |

b3 근거: 컨테이너 카드 28px / 내부 요소 20px은 앱 전체에서 이미 일관된 두 단계다(S9). Card 컴포넌트 자체가 `rounded-xl`이라 문서가 틀린 것이다. 사용자가 b1을 고르면 아래 7.3의 파일·줄 목록과 회귀 예외를 적용한다.

### (c) 티커 표기 — 칩 + 툴팁 제거(추천)

- c1 (추천) H-5와 같은 칩 `VTI 60%`, 툴팁 제거. 이유: 키보드·터치에서 접근 불가인 정보는 H-5가 이미 제거했다(decisions 2026-10-20). 툴팁 본문은 이름이 공백 없이 붙는 형태(S3)라 품질도 낮다. 비중(`asset.weight`)은 데이터에 있었는데 보이지 않았다.
- c2 칩 + 툴팁 유지: 비추천(H-5와 불일치, 행 전체가 링크가 되면 트리거와 링크 클릭이 겹친다).
- 잃는 것: 툴팁의 `longName`/`holdings`/`sectors`. 대체 위치는 상세 페이지(이번 범위 밖, 추가 제안 P2).

### (d) `formatWeightPercent` 재사용 위치

- **d1 (추천)** `./portfolioPresetsModel`에서 그대로 import. 이유: 같은 폴더, 기존 테스트(`portfolioPresetsModel.test.ts`)가 그 위치를 가정, `utils.ts` 수정 0, 파일 하나 더 만지지 않는다.
- d2 `utils.ts`로 승격(신규 추가, 기존 함수 불변): 3곳 이상이 쓰기 시작하면 그때 이동한다. 지금은 2곳(`portfolioPresets`, `portfolioList`)이라 비추천. 이동하면 테스트·H-5 import도 바뀌어 회귀 범위가 늘어난다.

### (e) 링크·행 클릭

- e1 (추천) H-5 방식. `h3 > Link` + `after:absolute after:inset-0`(각진 오버레이), `li`에 `group relative`, hover `bg-muted`, `has-[:focus-visible]:ring-2 ring-ring`. `underline`·`text-lg` 제거, `text-base font-medium text-foreground`.
- `aria-label` = `` `${표시 이름} 상세 보기` `` (예: `3펀드 포트폴리오 상세 보기`). 표시 이름으로 시작하므로 접근 가능한 이름이 보이는 글자를 포함한다(label-in-name, 가설: 보조기기별 처리 차이). 링크 이유: 이동이므로 링크가 맞다(H-5와 같은 근거).
- 행 오른쪽 `ArrowRight`(`size-6 text-primary`, `aria-hidden`)로 클릭 가능 표시를 대신한다. 밑줄을 없애므로 필수.

### (f) 단위 변환·표시 계산 위치

- **f1 (추천)** `src/components/home/portfolioListModel.ts` 신설(순수 함수) + `portfolioListModel.test.ts`. 이유: H-5가 `portfolioPresetsModel.ts`로 같은 일을 했다. 금액·퍼센트 문자열 규칙, "metrics 비어 있음" 판정, 방향 판정은 JSX 밖에서 테스트할 수 있어야 한다. a2에서는 단위 변환이 없지만 "빈 metrics = 0" 문제(S6)와 -0 방지가 필요하다.
- f2 `portfolioList.tsx` 안에 인라인: 비추천(테스트 불가, 컴포넌트 비대).
- 이 파일은 `utils.ts`를 수정하지 않고 import만 한다. DTO 타입은 import하지 않고 필요한 필드만 받는 구조적 타입을 쓴다.

### (g) 그 외 — 맥락 줄(초기 금액·기간) 추가 (추천: 예)

- 근거: "+45.20%"가 몇 년 동안인지, "$14,520.00"이 얼마에서 시작했는지 모르면 숫자를 해석할 수 없다. 두 값 모두 이미 DTO에 있다(`initialAmount`, `setting.startDate/endDate`).
- g1 (추천) `초기 $10,000.00`, `기간 2015.01 ~ 2024.12` 각 한 줄(`text-xs text-muted-foreground`). g2 생략(행이 짧아지나 위 문제가 남음).
- 기간의 월 표기는 로컬 시간대 `getFullYear/getMonth`로 만든다. 상세 페이지가 `date-fns format`(로컬)으로 시작일·종료일을 찍으므로 같은 기준이다. (가설: 서버 함수가 `Date`를 `Date`로 복원한다. `$id.tsx`가 `format(portfolioData.setting.startDate, ...)`을 그대로 쓰므로 복원되거나 문자열도 처리되는 것으로 본다. 모델 함수는 `Date | string | number | null | undefined`를 받고 `new Date()`로 해석, 무효면 빈 문자열.)
- 사용자가 g2를 고르면 5.1의 해당 두 `dd`와 `formatPortfolioPeriod`·`initialAmountLabel`을 만들지 않는다.

## 4. 확정안 (a2·b3·c1·d1·e1·f1·g1 기준)

### 4.1 행 구조

```
section 루트(변경 없음 + h2는 {title} 재사용)
└ ul.divide-y                       (옛 ol.gap-4)
   └ li  group relative              행 전체 = 링크 영역
      ├ div.content                  (min-w-0 flex-1, 모바일 세로 / lg 가로)
      │  ├ div.left                  이름·설명·칩
      │  │  ├ h3 > Link              이름 (stretched link)
      │  │  ├ p                      설명 | '설명 없음'
      │  │  └ ul[aria-label]         칩 VTI 60%  | 없으면 p '구성 종목 없음'
      │  └ dl.metrics                수치
      │     ├ div: dt 최종 평가액 / dd $14,520.00 / dd 초기 $10,000.00
      │     └ div: dt 누적 수익률 / dd ▲ +45.20% / dd 기간 2015.01 ~ 2024.12
      └ ArrowRight (aria-hidden)
```

순서 근거: 이름(무엇인가) → 설명 → 구성(무엇으로) → 수치(결과). 모바일에서는 수치가 칩 아래로 내려가고, `lg` 이상에서는 오른쪽 열로 간다. 가장 먼저 봐야 할 것은 수익률이지만 이름이 없으면 수익률이 무엇의 것인지 모르므로 이름이 앞이다. 수치 안에서는 평가액 → 수익률 순(현재 H-2 순서 유지).

### 4.2 JSX·클래스 확정안 (목록 분기만)

```tsx
<div className="flex flex-col w-full gap-6 bg-card rounded-xl border border-border p-6">
  {title}
  <ul className="divide-y divide-border">
    {portfolios.map((portfolio) => {
      const name = portfolioDisplayName(portfolio.name)
      const display = portfolioMetricsDisplay(portfolio.metrics)
      const direction = RETURN_DIRECTION_STYLE[display.direction]
      const DirectionIcon = direction.Icon
      const initialLabel = initialAmountLabel(portfolio.initialAmount)
      const period = formatPortfolioPeriod(portfolio.setting.startDate, portfolio.setting.endDate)
      return (
        <li
          key={portfolio.id}
          className="group relative flex items-center justify-between gap-3 rounded-lg p-3 transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h3 className="text-base font-medium text-foreground break-words">
                {/* H-5와 같은 stretched link. 모서리 클릭이 빠지지 않게 오버레이는 각지게 둔다 */}
                <Link
                  to="/portfolio/$id"
                  params={{ id: portfolio.id }}
                  aria-label={portfolioLinkLabel(portfolio.name)}
                  className="text-foreground outline-none after:absolute after:inset-0"
                >
                  {name}
                </Link>
              </h3>
              <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                {portfolio.description || '설명 없음'}
              </p>
              {portfolio.assets.length > 0 ? (
                <ul aria-label="구성 종목과 비중" className="flex flex-wrap items-center gap-1.5">
                  {portfolio.assets.map((asset) => (
                    <li key={asset.id} className="rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground">
                      <span className="font-medium">{asset.symbol}</span>{' '}
                      <span className="text-muted-foreground">{formatWeightPercent(asset.weight)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">구성 종목 없음</p>
              )}
            </div>

            <dl className="flex shrink-0 flex-wrap gap-x-8 gap-y-3 lg:flex-col lg:items-end lg:gap-2">
              <div className="flex flex-col gap-0.5 lg:items-end">
                <dt className="text-xs text-muted-foreground">최종 평가액</dt>
                <dd className="whitespace-nowrap text-base font-medium text-foreground">{display.amountText}</dd>
                {initialLabel && <dd className="whitespace-nowrap text-xs text-muted-foreground">{initialLabel}</dd>}
              </div>
              <div className="flex flex-col gap-0.5 lg:items-end">
                <dt className="text-xs text-muted-foreground">누적 수익률</dt>
                <dd className={cn('flex items-center gap-1 whitespace-nowrap text-base font-medium', direction.color)}>
                  {DirectionIcon && <DirectionIcon aria-hidden="true" className="size-4" />}
                  {display.returnText}
                  {display.missing && <span className="sr-only">계산된 값이 없습니다</span>}
                </dd>
                {period && <dd className="whitespace-nowrap text-xs text-muted-foreground">기간 {period}</dd>}
              </div>
            </dl>
          </div>
          <ArrowRight aria-hidden="true" className="size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
        </li>
      )
    })}
  </ul>
</div>
```

```tsx
// portfolioList.tsx 상단 상수 (trendList.tsx DIRECTION_STYLE과 같은 색·아이콘)
const RETURN_DIRECTION_STYLE = {
  up: { color: 'text-green-700', Icon: ArrowUp },
  down: { color: 'text-red-700', Icon: ArrowDown },
  flat: { color: 'text-muted-foreground', Icon: Minus },
  none: { color: 'text-muted-foreground', Icon: null },
} as const
```

클래스 근거:
- 루트·`h2`: 루트는 옛 63행 그대로(`gap-6 rounded-xl p-6`). `h2`는 옛 64행의 중복 리터럴을 `{title}`(24~28행, 같은 클래스 `text-xl font-medium text-foreground tracking-tight`)로 바꾼다. 화면 결과는 같다.
- `ul.divide-y divide-border`: `portfolioPresets`와 같다. 옛 `border-y first:… last:…`는 삭제.
- `li`: `portfolioPresets.tsx` 31행과 클래스가 같다(`group relative flex items-center justify-between gap-3 rounded-lg p-3 transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring`).
- 칩: `portfolioPresets.tsx` 77행 클래스 그대로.
- 가로 배치 경계는 `lg`(1024px). `sm`·`md`가 아닌 이유: Gnb가 `md`(768px)부터 옆에 붙어 `main` 폭이 뷰포트보다 훨씬 좁다(M-2 8절, 코드 확인 `flex-col md:flex-row`). 800px에서 가로 배치를 하면 왼쪽이 ~190px로 줄어든다(계산값). `lg` 이전에는 항상 세로 배치라 `main` 폭을 몰라도 깨지지 않는다.
- `whitespace-nowrap`: 금액·퍼센트가 숫자 중간에서 줄바꿈되는 것을 막는다. 대신 쌍(`div`)이 `flex-wrap`으로 줄을 바꾼다.
- `line-clamp-2`: 설명은 최대 500자(스키마)라 행 높이를 키운다. 2줄로 자른다. 잘린 전체 글은 상세 페이지에 있다(코드 확인 `$id.tsx` 252~256).
- 색: `text-foreground`, `text-muted-foreground`, `text-green-700`, `text-red-700`, `text-primary`, `border-border`, `bg-card`, `bg-muted`, `ring-ring`만 쓴다. 새 토큰·무채색 하드코딩·`style={{}}` 없음.
- `import` 추가: `ArrowRight, ArrowUp, ArrowDown, Minus`(lucide-react), `formatWeightPercent`(`./portfolioPresetsModel`), `cn`(`#/lib/utils`), 모델 함수. `import` 제거: `CustomTooltip`, `useGetEtfInfos`, `formatUsd`(모델로 이동). 이름 `portfolio.name`은 이후 `Link` 안에서만 쓴다.

### 4.3 반응형·접근성

| 폭 | 레이아웃 | 기대 |
|---|---|---|
| 375 (카드 안쪽 295, `li` 안쪽 271, 화살표·gap 제외 콘텐츠 235 — 계산값) | 세로: 이름·설명·칩 → 수치 쌍이 가로로 나열되다 넘치면 줄바꿈 | 가로 넘침 0. 쌍 하나 폭 ≤ 약 165px(`$1,000,000,000.00` 16자 ≈ 150px, 추정) < 235 |
| 800 (`main` 폭은 Gnb 상태에 따라 다름, 추정) | 세로(`lg` 미만) | 위와 같음. Gnb 접힘·펼침 모두에서 확인 |
| ≥1024 | 가로: 왼쪽 `flex-1`, 수치 열 오른쪽 정렬 | 스모크만 확인(체크리스트 W3) |

접근성: `ul`>`li`>`h3`>`a` 구조, 탭 정지점 행당 1개(칩은 링크 아님). 접근성 트리에서 링크 이름은 `<이름> 상세 보기`. `dl`/`dt`/`dd`로 "라벨–값" 연결. 방향 아이콘은 `aria-hidden`이고 부호 문자(`+`/`-`)가 방향을 전한다(색만으로 전달하지 않음). 포커스 링은 행 단위(`has-[:focus-visible]`), 링크 자체 `outline-none`.

### 4.4 문구 확정안

| 위치 | 문구 |
|---|---|
| 평가액 라벨 | `최종 평가액` |
| 수익률 라벨 | `누적 수익률` |
| 초기 금액 줄 | `초기 $10,000.00` (`초기 ` + `formatUsd`) |
| 기간 줄 | `기간 2015.01 ~ 2024.12` |
| 링크 aria-label | `` `${이름} 상세 보기` `` (예: `3펀드 포트폴리오 상세 보기`) |
| 칩 목록 aria-label | `구성 종목과 비중` (H-5와 같음) |
| 설명 없음 | `설명 없음` (기존 유지) |
| 구성 종목 없음 | `구성 종목 없음` |
| 값 없음 | 화면 `-`, 스크린리더 `계산된 값이 없습니다` (`sr-only`) |
| 이름 비어 있음 | 화면·aria 모두 `이름 없음` |

## 5. 지표 표기 규칙과 예시

### 5.1 규칙

1. 금액: `formatUsd(finalAmount)` → `$14,520.00`, `-` (유한하지 않음).
2. 수익률: `formatSignedPercent(totalReturn)` — **입력은 퍼센트 단위**(12.34 → `+12.34%`). 곱셈·나눗셈 없음. 반올림해 0이면 무부호 `0.00%`.
3. 방향: 위 문자열의 첫 글자로 정한다. `+`면 up, `-`(숫자가 이어짐)면 down, 그 외 숫자는 flat. (`0.004` → `0.00%`는 flat. 부호를 문자열에서 읽으므로 반올림과 방향이 어긋나지 않는다.)
4. 비어 있음(`missing`): `totalReturn`이 유한하지 않거나, `totalReturn === 0 && finalAmount === 0`(S6). 이때 평가액·수익률 둘 다 `-`, 방향 `none`(아이콘 없음, `text-muted-foreground`).
5. `finalAmount`가 0이어도 `totalReturn !== 0`이면(-100%) 정상 표기(`$0.00`, `-100.00%`).
6. 초기 금액: 유한한 숫자면 `초기 ${formatUsd(v)}`, 아니면 빈 문자열(줄을 그리지 않음).
7. 기간: 두 날짜 모두 해석 가능할 때만 `yyyy.MM ~ yyyy.MM`, 아니면 빈 문자열.
8. 색은 상승 `green-700`, 하락 `red-700`, 보합·없음 `muted-foreground`. 등급(위험도 등)에는 의미색을 쓰지 않는다.

### 5.2 입력 → 화면 문자열 (테스트로 옮길 수 있는 표)

`portfolioMetricsDisplay({ totalReturn, finalAmount })` → `{ amountText, returnText, direction, missing }`

| ID | totalReturn | finalAmount | amountText | returnText | direction | missing |
|---|---|---|---|---|---|---|
| M1 | 12.3456 | 11234.5 | `$11,234.50` | `+12.35%` | up | false |
| M2 | -8.5 | 9150 | `$9,150.00` | `-8.50%` | down | false |
| M3 | 0 | 10000 | `$10,000.00` | `0.00%` | flat | false |
| M4 | 0.004 | 10000.04 | `$10,000.04` | `0.00%` | flat | false |
| M5 | -0.004 | 9999.96 | `$9,999.96` | `0.00%` | flat | false |
| M6 | 0.006 | 10000.06 | `$10,000.06` | `+0.01%` | up | false |
| M7 | 0 | 0 | `-` | `-` | none | true |
| M8 | NaN | 10000 | `-` | `-` | none | true |
| M9 | Infinity | 10000 | `-` | `-` | none | true |
| M10 | 123456.789 | 1234567890 | `$1,234,567,890.00` | `+123,456.79%` | up | false |
| M11 | -100 | 0 | `$0.00` | `-100.00%` | down | false |
| M12 | undefined | undefined | `-` | `-` | none | true |
| M13 | 5 | NaN | `-` | `+5.00%` | up | false |

`missing`이면 `amountText`도 `-`다(규칙 4). M13처럼 `totalReturn`은 정상이고 `finalAmount`만 무효면 평가액만 `-`다.

`formatPortfolioPeriod(start, end)` — 입력은 로컬 `new Date(y, m, d)`로 만든다(시간대 영향 제거).

| ID | start | end | 기대 |
|---|---|---|---|
| P1 | `new Date(2015, 0, 15)` | `new Date(2024, 11, 31)` | `2015.01 ~ 2024.12` |
| P2 | `new Date(2024, 4, 1)` | `new Date(2024, 4, 20)` | `2024.05 ~ 2024.05` |
| P3 | `null` | `new Date(2024, 11, 31)` | `` (빈 문자열) |
| P4 | `new Date('x')` | `new Date(2024, 11, 31)` | `` |
| P5 | `undefined` | `undefined` | `` |

`initialAmountLabel(v)`

| ID | v | 기대 |
|---|---|---|
| I1 | 10000 | `초기 $10,000.00` |
| I2 | 1000000000 | `초기 $1,000,000,000.00` |
| I3 | NaN | `` |
| I4 | undefined | `` |

`portfolioDisplayName(name)` / `portfolioLinkLabel(name)`

| ID | name | displayName | linkLabel |
|---|---|---|---|
| L1 | `3펀드 포트폴리오` | `3펀드 포트폴리오` | `3펀드 포트폴리오 상세 보기` |
| L2 | `  내 포트  ` | `내 포트` | `내 포트 상세 보기` |
| L3 | `` | `이름 없음` | `이름 없음 상세 보기` |
| L4 | `   ` | `이름 없음` | `이름 없음 상세 보기` |
| L5 | (100자 공백 없는 문자열) | 그대로 | `<그대로> 상세 보기` |

### 5.3 테스트 파일 위치

- `src/components/home/portfolioListModel.ts` (신규): `portfolioMetricsDisplay`, `formatPortfolioPeriod`, `initialAmountLabel`, `portfolioDisplayName`, `portfolioLinkLabel`. `import { formatUsd, formatSignedPercent } from '#/lib/utils'`.
- `src/components/home/portfolioListModel.test.ts` (신규): 5.2의 표를 `it.each`로. `portfolioPresetsModel.test.ts` 형식을 따른다.
- 기존 `utils.test.ts`·`portfolioPresetsModel.test.ts`는 수정하지 않는다.

## 6. 상태별 표

### 6.1 값 상태

| 상태 | 평가액 | 수익률 | 초기·기간 줄 | 비고 |
|---|---|---|---|---|
| 정상 양수 | `$14,520.00` | `▲ +45.20%` green-700 | 표시 | |
| 음수 | `$8,300.00` | `▼ -17.00%` red-700 | 표시 | 부호·화살표·색 |
| 0%(반올림 포함) | `$10,000.00` | `— 0.00%` muted | 표시 | 무부호 |
| metrics 없음(0/0) | `-` | `-`(아이콘 없음, sr-only 안내) | 표시(초기·기간은 별개 데이터) | 거짓 "$0.00 / 0.00%" 방지 |
| NaN·Infinity | `-` | `-` | | 표시 문자열에 `NaN`·`Infinity`가 나오지 않음 |
| 매우 큼 | `$1,234,567,890.00` | `+123,456.79%` | | `whitespace-nowrap`, 쌍이 줄을 바꿔 가로 넘침 없음. 375px에서 한 줄에 한 쌍 |
| CAGR·MDD | 표시하지 않음 | | | 저장값 0 고정(S5) |

### 6.2 구조 상태

| 상태 | 기대 |
|---|---|
| 자산 1개 | 칩 1개 `VTI 100%` |
| 자산 2~4개 | 칩 한 줄 또는 두 줄(`flex-wrap`) |
| 자산 8개 | 375px에서 칩 4줄 안팎(계산값: 칩 폭 약 75~85px, 한 줄 3개), 행 높이만 커지고 가로 넘침 0 |
| 자산 0개 | `구성 종목 없음` 한 줄 |
| 비중 비정상 | `formatWeightPercent`가 `-` → 칩 `VTI -` |
| 이름 100자 공백 없음 | `break-words`+`min-w-0`로 줄바꿈, 가로 넘침 0 |
| 이름 비어 있음 | `이름 없음` |
| 설명 500자 | `line-clamp-2`로 2줄 |
| 설명 없음 | `설명 없음` |
| 포트폴리오 1개·여러 개 | 구분선 `divide-y`(첫 행 위·마지막 행 아래 선 없음) |
| 로딩·오류·빈 상태 | 변경 없음(H-4) |

## 7. (b) 안별 파일·변경 문장

### 7.1 b3 (추천) — 코드 변경 없음. research.md 정정(매니저가 사용자 승인 후)

현재 83행: `Card `rounded-lg`(20px) + `border border-border`, shadow 미사용.`
바꿀 문장: `페이지 카드(`ui/card.tsx`, Home의 섹션 카드)는 `rounded-xl`(28px) + `border border-border`, shadow 미사용. 카드 안의 행·타일·오류 박스·툴팁은 `rounded-lg`(20px). 토큰은 `--radius-lg` 20px, `--radius-xl` 28px(`styles.css`).`

### 7.2 b1 — 선택 시

| 파일 | 줄(기준 커밋) | 변경 | 겹치는 이전 작업 |
|---|---|---|---|
| `src/routes/_authenticated/index.tsx` | 22 | `rounded-xl`→`rounded-lg` | H-3(`h2 mb-1`만 바꿈) |
| `src/components/home/portfolioPresets.tsx` | 16 | 같음 | H-5 G6 "카드 래퍼 그대로" 예외 |
| `src/components/home/portfolioList.tsx` | 33·43·132 (H-4 분기) + 63 (목록 분기) | 같음 | H-4 "목록 외 분기 diff 0"에 3줄 예외 |

회귀 예외: 체크리스트 G1·G2에서 위 줄에 한해 허용. 나머지 비교는 b3와 같다. 그리고 `research.md`는 `Card rounded-lg` 문장을 그대로 두되 "Home 카드"로 한정하는 보완이 필요하다. 다른 페이지와 반경이 달라지는 점은 사용자가 감수해야 한다.

### 7.3 b2 — 선택 시 별도 명세 필요(이번 작업에서 구현하지 않음)

`ui/card.tsx`(15행의 `rounded-xl`과 `*:[img…]:rounded-t-xl/b-xl`), `ui/dialog.tsx`, `ui/popover.tsx`, `backtesting/{portfolioSetting,portfolioMetrics(12),portfolioBuilder(6)}`, `portfolio/{aiAnalyzePanel,portfolioListItem,portfolioList(2)}`, `tag/customTag.tsx`, `routes/.../backtesting/index.tsx`, Home 4곳. 전 페이지·모달 스크린샷 비교 필요. "ui/* 수정 금지"를 사용자가 해제해야 한다.

## 8. 800px·375px 검증

### 8.1 콘솔 코드 (M-2 10절 방식)

```js
// 목록 분기 측정 (포트폴리오가 1개 이상 있는 상태)
const h = [...document.querySelectorAll('h2')].find((e) => e.textContent.trim() === '내 포트폴리오')
const root = h.closest('div.gap-6')
const list = root.querySelector(':scope > ul')
const rows = [...list.querySelectorAll(':scope > li')]
const main = document.querySelector('main')
const de = document.documentElement
console.table({
  rootOverflow: root.scrollWidth - root.clientWidth,         // 통과: <= 0
  mainOverflow: main.scrollWidth - main.clientWidth,         // 통과: <= 0
  docOverflow: de.scrollWidth - de.clientWidth,              // 통과: <= 0
  rows: rows.length,
  rowOverflow: rows.map((r) => r.scrollWidth - r.clientWidth).join(),                       // 모두 <= 0
  chipsOverflow: rows.map((r) => { const u = r.querySelector('ul'); return u ? u.scrollWidth - u.clientWidth : 0 }).join(), // 모두 <= 0
  ddOverflow: rows.map((r) => Math.max(...[...r.querySelectorAll('dd')].map((d) => d.scrollWidth - d.clientWidth))).join(),  // 모두 <= 0
  rowHeights: rows.map((r) => Math.round(r.getBoundingClientRect().height)).join(),         // 모두 >= 44
  linkAtCenter: rows.map((r) => { const b = r.getBoundingClientRect(); const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return el?.closest('a')?.getAttribute('href') ?? 'none' }).join(),  // 모두 /portfolio/<id>
  linkAtCorner: rows.map((r) => { const b = r.getBoundingClientRect(); const el = document.elementFromPoint(b.left + 2, b.top + 2); return el?.closest('a') ? 'a' : 'none' }).join(),  // 모두 a
  radius: getComputedStyle(root).borderTopLeftRadius,        // b3: '28px' / b1: '20px'
  rowRadius: getComputedStyle(rows[0]).borderTopLeftRadius,  // '20px'
  direction: getComputedStyle(rows[0].querySelector('.flex-1')).flexDirection,  // 800·375: column / 1280: row
  tabStops: rows.map((r) => r.querySelectorAll('a,button,[tabindex]').length).join(), // 모두 1
  rowCardsLeftOutside: rows.some((r) => r.getBoundingClientRect().right > root.getBoundingClientRect().right + 1),  // false
})
```

```js
// 방향·색·부호 일치
;[...document.querySelectorAll('h2')].find((e) => e.textContent.trim() === '내 포트폴리오')
  .closest('div.gap-6').querySelectorAll(':scope > ul > li').forEach((r) => {
    const dd = [...r.querySelectorAll('dd')].find((d) => /%$/.test(d.textContent.trim()) || d.textContent.trim().startsWith('-'))
    console.log(dd?.textContent.trim(), getComputedStyle(dd).color, !!dd?.querySelector('svg'))
  })
// 기대: '+' -> rgb(21, 128, 61) + svg, '-숫자' -> rgb(185, 28, 28) + svg, '0.00%' -> muted + svg(Minus), 값 없음 '-' -> muted + svg 없음
```

```js
// H2: main이 넘칠 때 원인 요소 (M-2 10.1과 같은 코드). 지목 요소가 내 포트폴리오 카드 안이면 실패, 밖이면 '범위 밖'으로 보고
const main = document.querySelector('main'); const limit = main.getBoundingClientRect().right + 1
const clipped = (el) => { for (let p = el.parentElement; p && p !== main; p = p.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true } return false }
;[...main.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > limit && !clipped(el))
  .map((el) => ({ tag: el.tagName, cls: String(el.className).slice(0, 60), right: Math.round(el.getBoundingClientRect().right),
    inList: !!el.closest('div.gap-6')?.querySelector('h2')?.textContent.includes('내 포트폴리오') }))
```

### 8.2 통과 조건

| 기준 | 800px | 375px |
|---|---|---|
| 카드 루트 넘침 | `rootOverflow <= 0` | 같음 |
| 행 내부 넘침 | `rowOverflow`·`chipsOverflow`·`ddOverflow` 모두 `<= 0` | 같음 |
| 페이지 넘침 (H1) | `mainOverflow <= 0`, `docOverflow <= 0` | 같음 |
| 레이아웃 | `direction: column`, 수치 쌍이 칩 아래 | 같음. 쌍이 한 줄에 안 들어가면 줄바꿈, 숫자 중간 줄바꿈 없음 |
| 클릭 영역 | `linkAtCenter`·`linkAtCorner` 모두 링크 | 같음 |
| 높이 | `rowHeights >= 44` | 같음 |
| Gnb 상태 | 800px에서 Gnb 접힘·펼침 둘 다 위 조건 | 해당 없음(상단 배치) |
| H2 | H1 실패 시 `inList: true` 요소 0개 | 같음 |

800px에서 Gnb 폭(접힘 `w-16` 또는 펼침)에 따라 `main` 폭이 다르다(추정, M-2와 같음). 숫자가 아니라 조건으로 판정한다.

## 9. 브라우저 검증용 데이터 준비

1. 개발 서버를 켠다(`pnpm dev`, 주소는 터미널 출력). `/login`에서 `가입없이 시작하기` 버튼(`login.tsx` 58~66행)으로 게스트 로그인 → Home.
2. 포트폴리오 1개 만들기: Home `추천 포트폴리오` 행의 `3펀드 포트폴리오`(링크 `/backtesting?presetId=three-fund`) 클릭 → 이름·설명·자산이 채워진다(`backtesting/index.tsx` 121~133행, 코드 확인).
3. **날짜는 직접 설정해야 한다**: 두 번째 `useEffect`(135~141행)가 마운트마다 시작일·종료일을 오늘로 덮어쓴다(코드 확인). `PortfolioSetting`의 `시작일`·`종료일`(24·38행)을 채운다. 양수 사례: 시작 2015-01-01 / 종료 2024-12-31.
4. `백테스트 실행` → 결과가 나오면 `저장하기`(버튼은 결과 생성 전에는 비활성) → `포트폴리오가 저장되었습니다` 토스트 후 `/portfolio`로 이동(207행). Home으로 이동해 `내 포트폴리오`를 본다.
5. **음수 수익률 사례**: 같은 방식으로 `성장 중심형`(QQQ 40% 포함, 리밸런싱 월간)을 만들고 기간을 하락 구간으로 잡는다. 예: 2021-12-01 ~ 2022-12-31. (추정: 이 구간은 미국 주식·채권이 함께 하락해 음수. 실제 부호는 저장 후 화면에서 확인하고 보고서에 기록. 음수가 아니면 기간을 바꿔 다시 저장한다. 같은 이름도 저장 가능한지는 코드로 확인하지 못했으므로 이름을 바꾼다.)
6. **자산 많은 사례**: 새 포트폴리오에서 `ETF를 선택하세요`로 8개를 추가한다(추가 시 비중 0, `portfolioBuilder.tsx` 50행). 비중 입력칸에 합이 100이 되게 정수로 입력(예: 12·12·12·12·12·12·14·14). 합이 100이 아니면 `백테스트 실행`이 막힌다(스키마 `|합−1| < 0.0001`). `비중 초기화`는 전부 0으로 만드는 버튼이다(73~79행).
7. **긴 이름·설명**: 이름 100자(공백 없이) 하나, 설명 500자 하나(스키마 상한). 상한 초과는 저장이 막힌다.
8. **metrics 없음 사례(M7)**: 정상 경로로는 만들 수 없다(저장 시 항상 값이 들어감). 대안: 코드 판독 + 단위 테스트 M7·M8·M12로 대체하고 보고서에 "브라우저 미확인, 테스트로 통과"라고 적는다. (가설: DevTools Local Overrides로 `getPortfolios` 서버 함수 응답을 바꾸는 방법이 있으나 응답이 직렬화 형식이라 쉽지 않다. 시도하지 않아도 된다.)
9. **0%·반올림 0 사례**: 같은 날짜를 시작·종료로 쓸 수 없다(`종료일 > 시작일` 검증). 만들기 어려우므로 테스트 M3~M5로 대체하고 기록한다.
10. 게스트 데이터는 이 앱에서 자동 삭제되지 않는다(plan.md「게스트 판정·만료 정리」). 검증 후 `/portfolio`에서 삭제하거나 그대로 둔다.
11. 기록 방법: 보고서에 사례마다 `{이름, 사례 종류, 표시된 평가액·수익률 문자열, 375/800 콘솔 결과}`를 표로 적고, 만들지 못한 사례는 `미확인(사유, 대체 근거)`로 적는다. 스크린샷은 800·375 각 1장(목록 전체).

## 10. 검증 체크리스트

판정은 (c)를 그대로 만족하면 통과, 하나라도 어긋나면 실패. 결정은 추천안(a2·b3·c1·d1·e1·f1·g1) 기준이며 다른 안을 고르면 7절과 해당 열을 바꿔 읽는다. 브라우저는 Windows 데스크톱 Chrome.

### 10.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| A1 | 사용하지 않는 지표를 읽지 않는다 (a2) | grep `metrics\.(cagr\|mdd\|volatility\|sharpRatio)` in `portfolioList.tsx`·`portfolioListModel.ts` | 0건. `portfolio.metrics` 접근은 `totalReturn`·`finalAmount`뿐 |
| A2 | 수익률 단위 변환 없음 | grep `\* 100\|\*100\|/ 100` in `portfolioListModel.ts`·`portfolioList.tsx` | 0건 (퍼센트 그대로 `formatSignedPercent`) |
| A3 | 포매터 사용 | grep `formatUsd\|formatSignedPercent` in `portfolioListModel.ts` | 각 1건 이상. `toFixed\|toLocaleString\|Intl\.NumberFormat` 0건 |
| R1 | 라벨 | 브라우저 + 접근성 트리 | `dt` 텍스트가 정확히 `최종 평가액`, `누적 수익률`. 각 행마다 한 쌍 |
| R2 | 수익률 방향 표기 | 8.1 두 번째 코드, 양수·음수 사례 | 양수 `+x.xx%` + `rgb(21, 128, 61)` + svg, 음수 `-x.xx%` + `rgb(185, 28, 28)` + svg. 부호가 숫자에 붙어 있음 |
| R3 | 값 없음·NaN | 테스트 M7·M8·M9·M12 | `-` 출력, `NaN`·`Infinity`·`$0.00 0.00%` 거짓 쌍이 없음 |
| R4 | 맥락 줄 (g1) | 브라우저 | `초기 $…`, `기간 yyyy.MM ~ yyyy.MM`이 각 행에 보임. 날짜 무효 시 줄 없음(테스트 P3~P5) |
| L1 | 링크 | grep `to="/portfolio/\$id"` 1건, `after:absolute after:inset-0` 1건 in `portfolioList.tsx`. `underline`·`text-lg` 0건(목록 분기) | 일치 |
| L2 | 링크 이름 | 접근성 트리 | 링크 이름 `<이름> 상세 보기` (행당 1개). `[ VTI ]` 같은 링크 아님 |
| L3 | 행 전체 클릭 | 8.1 `linkAtCenter`·`linkAtCorner`, 실제 클릭 | 모두 해당 상세 페이지 URL. 칩·수치·화살표 위를 클릭해도 이동 |
| L4 | 키보드 | Tab·Enter | 행당 탭 정지점 1개(`tabStops` 모두 1). 포커스 시 행에 링 보임(`box-shadow`에 `rgb(73, 79, 223)` 포함). Enter로 이동 |
| T1 | 티커 칩 | grep `\[ \|CustomTooltip\|useGetEtfInfos\|개의 자산` in `portfolioList.tsx` | 0건. `formatWeightPercent` import 1건(`./portfolioPresetsModel`), 호출 1건 |
| T2 | 칩 모양 H-5와 동일 | grep `rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground` | `portfolioPresets.tsx` 1건, `portfolioList.tsx` 1건 (문자열 동일) |
| T3 | 칩 접근성 | 접근성 트리 | `ul` 이름 `구성 종목과 비중`, 항목 텍스트 `VTI 60%` |
| T4 | 자산 0개 | 코드 판독(브라우저 불가) | `구성 종목 없음` 분기 존재, `ul` 미렌더 |
| C1 | 카드 반경 (b3) | 8.1 `radius`, `rowRadius` | 루트 `28px`, 행 `20px`. 목록 분기 루트 클래스에 `rounded-xl` 유지. (b1이면 루트 `20px`이고 7.2의 4곳이 바뀜) |
| C2 | research 문장 (b3) | 매니저가 갱신한 research.md 83행 | 7.1 문장으로 교체. (구현자는 수정하지 않음) |
| W1 | 800px | 8.2 800px 열 | 전 항목 통과 (Gnb 접힘·펼침 둘 다) |
| W2 | 375px | 8.2 375px 열 | 전 항목 통과 |
| W3 | 1280px 스모크 | 브라우저 | `direction: row`, 수치 열이 오른쪽에 우측 정렬, 가로 넘침 0 |
| H1 | 페이지 가로 넘침 | 8.1 `mainOverflow`·`docOverflow` | 800·375 모두 `<= 0` |
| H2 | H1 실패 시 원인 | 8.1 H2 코드 | `inList: true` 0개. 밖이면 "범위 밖"으로 보고 |
| S1 | 데이터 상태별 | 9절 사례 표 | 양수·음수·자산 많음·긴 이름·긴 설명이 6.1·6.2 표와 일치. 만들지 못한 사례는 "미확인 + 대체 근거" 기록 |
| S2 | 중간 색 대비 | hover(`bg-muted`) 상태에서 수익률 색 대비를 계산 | 4.5:1 이상. 미달이면 보고만 하고 색을 바꾸지 않는다(H-2·H-5와 같은 색 규칙, 가설) |
| D1 | 새 토큰·하드코딩 없음 | grep `style=\{\{`, `(bg\|text\|border\|ring)-(white\|black\|gray\|slate\|zinc\|neutral\|stone)`, `#[0-9a-fA-F]{3,6}` in 변경 파일 | 0건. 색 클래스는 `text-foreground text-muted-foreground text-green-700 text-red-700 text-primary border-border bg-card bg-muted ring-ring`뿐 |
| T5 | 순수 함수 테스트 | `pnpm vitest run src/components/home/portfolioListModel.test.ts` | 5.2의 M1~M13, P1~P5, I1~I4, L1~L5 모두 통과(`it.each`) |

### 10.2 회귀·공통 (G)

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | 로딩·오류·빈 상태 분기 diff 0 | `git diff -U0 -- src/components/home/portfolioList.tsx`의 hunk 헤더를 **옛 줄 번호**로 판독 | 옛 32~61행(로딩·오류)·130~139행(빈 상태)을 건드리는 hunk 0개. 허용 구간: 1~6(import), 18~22(`useGetEtfInfos` 삭제), 62~129(목록 분기). (b1이면 33·43·132행의 `rounded-xl`→`rounded-lg` 3줄 허용) |
| G2 | `useGetPortfolios` 호출·로딩 판정 불변 | 같은 diff | 9~16행 변경 0. `isLoading ? … : error ? … : portfolios && portfolios.length > 0 ? … : …` 삼항 구조 불변 |
| G3 | H-5 `portfolioPresets.tsx` diff 0 | `git diff --stat -- src/components/home/portfolioPresets.tsx src/components/home/portfolioPresetsModel.ts src/components/home/portfolioPresetsModel.test.ts` | 0 (b1이면 `portfolioPresets.tsx` 16행 한 줄 예외) |
| G4 | M-2 `trendList.tsx`·`useHorizontalScroll`·`horizontalScroll*` diff 0 | `git diff --stat` | 0 |
| G5 | `titleComponent.tsx`(H-4 CTA·게스트 안내) diff 0 | 같음 | 0 |
| G6 | `src/routes/_authenticated/index.tsx` diff 0 | 같음 | 0 (b1이면 22행 한 줄 예외) |
| G7 | `ui/*`·`customTooltip`·`utils.ts`·DTO·서버·훅·계산 diff 0 | `git diff --stat` | `src/components/ui/`, `src/components/tooltip/`, `src/lib/utils.ts`, `src/lib/utils.test.ts`, `src/interface/`, `src/lib/server/`, `src/lib/hooks/`, `src/lib/backtestCalculator.ts`, `src/components/backtesting/`, `src/routes/_authenticated/portfolio/`, `src/routes/_authenticated/backtesting/`, `src/styles.css` 모두 없음 |
| G8 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G9 | 타입·린트·테스트 | `pnpm check` | 종료 코드 0. 미사용 import(`CustomTooltip`, `useGetEtfInfos`, `formatUsd`) 없음 |
| G10 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `src/components/home/portfolioList.tsx`, 신규 `portfolioListModel.ts`·`portfolioListModel.test.ts`. 그 외 없음(문서 `docs/design-review/m-3/*` 제외). b1이면 7.2의 2개 파일 추가 |
| G11 | 기준 커밋 | `git log -1 --format=%h` (작업 시작 전) | `2902718` |
| G12 | `console.*` 미추가 | grep `console\.` in 변경 파일 | 신규 0건 |
| G13 | 다른 Home 카드 화면 불변 | 추천 포트폴리오·시장 현황·벤치마크·제목 줄 스크린샷 비교(800·375) | 같음. 로딩·빈·오류 카드 높이도 이전과 같음(로딩·빈 125px, H-4 측정) |
| G14 | 요청 수 | DevTools Network, Home 새로고침 | `etf-infos` 계열 요청이 이전과 같음(추정: `trendList`가 계속 호출). 늘어나면 보고 |

## 11. 구현 작업 단위 (파일 단위, 같은 파일 두 작업 금지)

| 순서 | 작업 | 파일 | 의존 | 내용 |
|---|---|---|---|---|
| 1 | 순수 함수·테스트(신규) | `src/components/home/portfolioListModel.ts`, `src/components/home/portfolioListModel.test.ts` | 없음 | 5.1 규칙, 5.2 표를 `it.each`로 |
| 2 | 목록 분기 | `src/components/home/portfolioList.tsx` | 1 | 4.2절. import 정리, `RETURN_DIRECTION_STYLE`, 목록 분기만 교체. `useGetEtfInfos` 호출 삭제 |
| 3 | (b1 선택 시만) 반경 | `src/routes/_authenticated/index.tsx`, `src/components/home/portfolioPresets.tsx` | 없음(2와 파일 분리) | 22행·16행의 `rounded-xl`→`rounded-lg`. `portfolioList.tsx`의 33·43·132행은 작업 2에서 함께 |
| 4 | (b3 선택 시) 문서 | `docs/research.md`, `docs/design/home.md`, `docs/decisions.md` | 사용자 승인 | 매니저가 갱신. 구현자는 만지지 않는다 |
| 5 | 리뷰어 교차 검토 | (수정 없음) | 1~3 | 10절 표 + 800·375 브라우저 |

**멈추고 사용자에게 묻는 조건**
1. 수정 금지 파일(10.2 G7 목록)을 바꿔야 해결되는 문제를 만났을 때.
2. `mdd`·`cagr`·`volatility`·`sharpRatio`를 화면에 써야 한다는 요구가 생겼을 때(저장값 0 고정, S5). 먼저 저장 로직·계산 버그 작업이 필요하다.
3. `formatUsd`·`formatSignedPercent`·`formatWeightPercent`가 5.2 표의 기대와 다른 문자열을 내놓을 때(함수를 고치지 말고 보고. 표의 M4~M6은 `Intl` 반올림 가정이다).
4. 4절 클래스 외에 새 색·토큰이 필요할 때.
5. H1이 실패하고 H2 코드가 목록 카드 안 요소를 지목해 `break-words`·`min-w-0`·`flex-wrap`으로 해결되지 않을 때.
6. 서버 함수가 `setting.startDate`를 `Date`로 돌려주지 않아 `formatPortfolioPeriod`가 항상 빈 문자열이 될 때(가설 3). 모델 함수의 해석 범위 안에서 해결되면 보고만 한다.
7. 같은 이름의 포트폴리오를 저장할 수 없어 9절 사례 준비가 막힐 때(이름을 바꿔서 해결되지 않을 때).

## 12. 확인 필요 사항

### 12.1 사용자 결정

(a) a2 / (b) b3 / (c) c1 / (d) d1 / (e) e1 / (f) f1 / (g) g1. 그 외에 사용자가 알아야 할 제품 문제는 아래 12.3.

### 12.2 추정·가설

1. (가설) `lg:`에서만 가로 배치가 안정적이다. 800px에서는 항상 세로이므로 Gnb 폭과 무관하다.
2. (가설) `line-clamp-2`가 현재 Tailwind v4 설정에서 동작한다(`@tailwindcss/line-clamp` 불필요). 안 되면 `overflow-hidden` + 최대 높이로 대체하지 말고 보고.
3. (가설) 서버 함수가 `Date`를 `Date`로 복원한다. `$id.tsx`가 같은 값을 `date-fns format`에 그대로 넣어 쓰므로 어느 쪽이든 모델의 `new Date()` 해석으로 처리된다(추정).
4. (가설) `Intl.NumberFormat('en-US', {maximumFractionDigits:2})`가 `0.004`를 `0.00`, `0.006`을 `0.01`로 반올림한다. 테스트 M4~M6가 확인한다.
5. (가설) `has-[:focus-visible]` 링과 `after:absolute` 오버레이가 `portfolioPresets`와 같이 동작한다(H-5 P6에서 확인된 구조).
6. (추정) 시뮬레이션 이중 구현(plan.md) 때문에 상세 페이지의 `portfolioSimulationMonthlyData`와 저장된 `totalReturn`이 미세하게 다를 수 있다. 목록↔상세 숫자 비교는 소수점 둘째 자리까지만 본다(`상세 페이지는 toFixed(3)`).
7. (추정) 음수 사례(2021-12 ~ 2022-12)가 실제로 음수인지는 데이터에 달려 있다.
8. (추정) 목록 순서는 DB 반환 순서다.

### 12.3 추가 제안 (범위 밖, 짧게)

- P1 (높음, 로직) `handleSave`가 `cagr`·`mdd`·`volatility`·`sharpRatio`를 0으로 저장한다. 상세 페이지 `$id.tsx`가 `연평균 수익률 0%`, `최대 낙폭 (MDD) 0%`, `샤프 비율 0`을 모든 포트폴리오에 보여 주고 있어 사용자가 "낙폭이 없다"고 오해할 수 있다. 저장 경로 수정 + 계산 버그 수정 + 기존 저장분 처리 방침을 한 작업으로 묶어 결정이 필요하다. 그 전에는 상세 페이지의 해당 카드를 숨기는 임시 조치도 검토할 만하다.
- P2 (중간) 상세 페이지의 `cagr`·`mdd`를 `*100` 없이 출력한다(S7). 값이 고쳐져 저장되는 순간 100배 틀리게 보인다. P1과 함께 고친다.
- P3 (낮음) `src/lib/ai/portfolioAgent.ts` 155행이 `finalAmount * 100`을 "총 수익률"로 쓴다(코드 확인). 이번 작업과 무관한 별도 버그.
- P4 (낮음) 목록 정렬 기준이 없다. 생성일 내림차순 등 명시적 `orderBy` 필요.
- P5 (낮음) 칩 순서를 비중 내림차순으로 정렬하면 읽기 쉽다(H-5도 데이터 순서 유지).
- P6 (낮음) `/portfolio` 목록(`portfolio/portfolioListItem.tsx`)은 이름 링크가 `h3 onClick`이라 키보드로 열 수 없고, 티커 표기 `(asset.weight * 100%)`는 부동소수점 오차(예: `33.300000000000004%`)가 날 수 있다(코드 확인 58행). 별도 정리 대상.

## 13. 갱신할 문장표 (이번에는 수정하지 않음)

### 13.1 `docs/design/home.md`

| 위치 | 현재 문장 | 바꿀 문장 |
|---|---|---|
| M-3 개선안 (156행) | `평가액에 라벨 "최종 평가액", 옆에 수익률 +12.34%(데이터 portfolio.metrics에 있는지 확인 필요, 확인 사항 11). … 링크는 font-medium text-foreground hover:underline. Home 카드 컨테이너는 Card 컴포넌트 또는 rounded-lg 중 하나로 통일(확인 사항 12: …)` | `평가액에 라벨 "최종 평가액", 수익률은 "누적 수익률"(+12.34%, 부호·화살표·색, 퍼센트 단위 그대로)과 초기 금액·기간 줄. 링크는 H-5와 같은 이름 stretched link(밑줄 없음, 행 전체 hover/포커스 링, 오른쪽 화살표), aria-label "<이름> 상세 보기". 티커는 칩 "VTI 60%"(툴팁·"N개의 자산" 삭제). 카드 컨테이너 반경은 xl(28px) 유지, 카드 안 요소는 lg(20px).` |
| M-3 문제 | (라벨·수익률·링크·티커·반경 항목) | `(해결, M-3) 이 항목들을 반영했다. 최대 낙폭·CAGR은 저장값이 항상 0이라 노출하지 않는다(plan.md 후보).` |
| 3절 D행 | `(M-3 남음) 라벨·수익률·링크·카드 반경` | `(M-3 반영) 라벨·누적 수익률·링크·칩. 신규 portfolioListModel.ts` |
| 4절 확인 사항 11 | `내 포트폴리오 목록에 수익률·최대 낙폭을 노출할 수 있는지(portfolio.metrics에 값이 있는지).` | `(해결, M-3) totalReturn(퍼센트)·finalAmount는 노출한다. cagr·mdd·volatility·sharpRatio는 저장 시 항상 0이라 노출하지 않는다(backtesting/index.tsx 195~202행). 수정은 별도 작업(P1).` |
| 4절 확인 사항 12 | `Home 카드 컨테이너가 rounded-xl인 것이 의도인지(research.md는 Card rounded-lg).` | `(해결, M-3) rounded-xl이 앱 전체 관행(Card 컴포넌트 포함)이고 안쪽 요소가 rounded-lg라는 두 단계 규칙으로 research.md를 정정했다(b3).` |

### 13.2 `docs/research.md`

| 위치 | 현재 문장 | 바꿀 문장 |
|---|---|---|
| 83행 | `Card rounded-lg(20px) + border border-border, shadow 미사용.` | b3: 7.1의 문장. b1: `Home 섹션 카드는 rounded-lg(20px)…, ui/card.tsx 기반 카드는 rounded-xl(28px)` |

### 13.3 `docs/decisions.md`

새 항목 `2026-10-21 M-3 …` 에 결정 (a)~(g)를 기록하고, H-4 10항의 "rounded-lg 통일은 M-3로 미룬다"가 b3(통일하지 않고 규칙을 정정)로 해소됐다고 적는다.

### 13.4 `docs/plan.md`

「계산 버그」 옆에 새 항목 `저장 metrics 0 고정(P1·P2)`을 등록한다(사용자 동의 후).
