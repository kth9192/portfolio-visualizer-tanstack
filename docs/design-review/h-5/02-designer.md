# 02. designer 결과 — H-5 위험도 5단계 + M-1 추천 포트폴리오 행 디자인 명세

- 작성: designer / 2026-10-20
- 대상: `src/components/home/portfolioPresets.tsx` 한 파일의 화면(+ 순수 함수 신규 파일)
- 표시 규칙: (코드 확인) 소스를 읽어 확인 / (계산값) 직접 계산 / (추정) 코드로만 짐작 / (가설) 라이브러리·브라우저 동작 미확인. 브라우저 실측은 하지 않았다.
- designer.md 요약이 낡은 곳: 없음.

## 1. 요약

1. 위험도는 **5칸 점 게이지 + 라벨**을 중립색 `Badge variant="outline"`(수정 없이 className만)로 보여 준다. 빨강(`destructive`)은 쓰지 않는다. 5단계는 채운 점 수(1~5)와 글자로 구분하므로 색이 필요 없고, 접근성 이름은 `위험도 5단계 중 4단계, 위험`이다.
2. 티커는 `[ VTI ]` 대신 `VTI 60%` 칩(`CardTicker`와 같은 `rounded-full border border-border bg-card text-foreground` 계열)으로 바꾼다. 비중은 부호 없는 `60%`로, 적합한 포매터가 없어 **신규 순수 함수 `formatWeightPercent`**(새 파일, `utils.ts` 불변)로 처리한다.
3. 티커 툴팁(longName+holdings+sectors)은 **제거**를 추천한다. 키보드·터치로 열 수 없고, 칩 20개를 탭 정지점으로 만들 수 없으며, 프리셋 선택 기준과 거리가 멀다. 제거하면 `etfInfos` 로딩 의존이 사라져 **로딩 표시 자체가 필요 없다**(차이 C). 행 전체를 누를 수 있게(stretched `Link`) 하고 이름 있는 링크 한 개가 행당 탭 정지점이 된다.

## 2. 코드로 확인한 현재 상태 (코드 확인)

| 항목 | 현재 | 근거 |
|---|---|---|
| 행 | `li.flex.items-center.justify-between.p-2.border-b`, 이름+Badge / 설명 `text-xs` / 티커 `ul.flex.gap-1.text-sm` / 우측 `Button size="icon" w-10 h-10` | `portfolioPresets.tsx` 33~106행 |
| 이동 | 버튼 `onClick`에서 `navigate({ to: '/backtesting', search: { presetId } })`. 링크가 아니라 버튼 | 18~20, 97~105행 |
| 위험도 | 5단계를 `secondary`/`outline`/`destructive` 3 variant로 접음. `destructive` = `bg-destructive/10 text-destructive` | 41~51행, `badge.tsx` 15~16행 |
| 티커 | `CustomTooltip` > `[ {symbol} ]`. 트리거는 `span`(tabIndex 없음), 내용은 symbol·longName·holdings 전부·sectors 전부. 비중 미표시 | 59~91행, `customTooltip.tsx` 27행 |
| 로딩 | `isLoading`이면 티커마다 `CustomSpinner`(크기 클래스 없음 → 0×0 가능, 추정). 티커·비중은 정적 `PORTFOLIO_PRESETS`라 로딩 불필요 | 56~58행, `customSpinner.tsx` |
| `etfInfos` 사용처 | Home 안에서 `trendList`, `portfolioList`도 같은 훅(같은 queryKey)을 쓴다. `portfolioPresets`가 호출을 빼도 요청 수는 변하지 않는다(캐시 공유) | grep `useGetEtfInfos` |
| key | `preset.name`. `preset.id`가 있다 | 34행, `portfolioPreset.ts` |
| 프리셋 | 6개. 위험도 MEDIUM 2·VERY_HIGH·HIGH·LOW·VERY_LOW 각 1. 티커 수 2~4개(성장 중심형 4개). 비중 합 모두 1.0(부동소수로는 0.9999999999999999 가능). 이름 6개 모두 유일 | `portfolioPreset.ts` |
| `riskTypeToKorean` | `{VERY_LOW:매우 안전, LOW:안전, MEDIUM:보통, HIGH:위험, VERY_HIGH:매우 위험}`. 이 파일에서만 쓴다. `riskTypeOptions` 사용처 0 | `riskType.ts`, grep |
| `presetId` 수신 | `backtesting/index.tsx`가 `presetId`로 `PORTFOLIO_PRESETS`를 찾아 폼을 채운다. 이 계약은 바꾸지 않는다 | 24, 121행 |
| 포커스 링 | `Button`은 `focus-visible:ring-2 ring-ring/50`. 토큰 `--ring: #494fdf` | `button.tsx`, `styles.css` 62행 |
| `has-[...]` 변형 | 저장소에서 이미 사용(`button.tsx`의 `has-[>svg]`) | `button.tsx` |

## 3. 결정 지점 (안·장단점·추천 — 결정은 사용자 몫)

### (a) 위험도에서 `destructive`(빨강) 제거 여부 (확인 사항 9)

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| a1 (추천) | 5단계 모두 중립 `outline` 배지 + 점 게이지. 빨강 없음 | 하락·오류(`red-700`, `destructive`)와 "위험 등급" 의미가 섞이지 않는다. 대비 17.1:1(계산값). 5단계가 모양(채운 점 수)으로 구분됨. 새 토큰 불필요 | 위험한 상품이 "눈에 띄는" 강조는 약해진다(점 5개가 모두 찬 것으로 대신 전달) |
| a2 | 점 게이지 + 상위 2단계(HIGH·VERY_HIGH)만 `destructive/10` 배경 유지 | 위험 강조 유지 | 글자 `text-destructive` `#e23b4a`가 흰 배경 4.24:1(H-2 계산값)이라 AA(4.5:1) 미달이고 `/10` 배경 위는 더 낮을 가능성(추정). 의미색 충돌 그대로. 새 대비 해결안 필요 |
| a3 | 단계별로 서로 다른 의미색(초록→빨강 그라데이션) | 직관적 | 상승/하락 색과 충돌, 색만으로 의미 전달, 새 색 필요 → 규칙 위반. 제외 |

추천: a1. 근거: 위험도는 "손실 방향" 정보가 아니라 "등급"이라 하락색을 빌리면 오류처럼 읽힌다(home.md H-5). 의미 전달은 점 수+글자+접근성 이름 세 가지로 충분하다.

### (b) 비중 표기 형식과 포매터 위치

형식은 `VTI 60%`(티커 + 공백 + 부호 없는 퍼센트, 소수 필요 시 최대 1자리, 끝자리 0 생략). `formatSignedPercent`는 `+60.00%`(부호·소수 2자리)라 부적합(코드 확인: `utils.ts` 68~75행).

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| b1 (추천) | 신규 `src/components/home/portfolioPresetsModel.ts`에 `formatWeightPercent(weight)` + 테스트. `utils.ts` 불변 | 이번 범위 안에서 끝남. `benchmarkChartModel.ts` 선례(H-3)와 같은 구조. 기존 함수 diff 0 보장 쉬움 | 다른 화면이 비중을 보이면 중복 가능 → 그때 `utils.ts`로 승격 |
| b2 | `utils.ts`에 `formatPercent` 추가 + `utils.test.ts` | 재사용 쉬움 | 공용 파일을 건드림(기존 함수는 불변이어도 G 회귀 판정이 복잡). 지금 사용처 1곳 |
| b3 | 컴포넌트 안 로컬 처리(`Math.round(w*100)+'%'`) | 가장 단순 | 테스트 불가, 12.5% 같은 값이 잘림, 부동소수 노출 위험 |

추천: b1. 숫자 구분(`en-US`)은 `utils.ts`의 기존 규칙과 같은 로케일을 쓰므로 새 표기 체계가 아니라 "소수 0~1자리" 변형이다.

### (c) 티커 툴팁 처리

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| c1 (추천) | 제거. 칩은 정적 텍스트 | 키보드·터치 차이 없음(모두 같은 정보). 탭 정지점 20개 → 0개. `etfInfos` 로딩·오류 의존 제거(차이 C 해결). 행 전체 링크(d)와 충돌 없음 | ETF 정식 이름(longName)을 Home에서 볼 수 없다. 이름은 백테스트 화면에서 확인 |
| c2 | 축소: `longName` 한 줄만, 마우스 호버 전용(`CustomTooltip disable={!longName}`) | 티커가 낯선 사용자에게 이름 제공 | 키보드·터치 불가(보조 정보라도 동등 대안 없음). 호버로 행 hover와 겹침 |
| c3 | 현행 유지 | 변경 없음 | holdings·sectors가 무제한 나열(긴 줄), 접근 불가, 로딩 때 스피너 문제 지속 |
| c4 | 칩을 포커스 가능한 버튼으로 바꿔 툴팁 | 키보드 가능 | 하는 일 없는 버튼 20개 추가, 터치는 Radix 탭으로 열리지 않을 가능성(가설) |

추천: c1. 근거: ① 프리셋을 고르는 기준(위험도·종목·비중)에 holdings·sectors가 필요하지 않다 ② 마우스 전용 정보는 정보 격차 ③ 탭 정지점 과다. 이름이 필요하면 c2를 쓰되 접근성 한계를 보고에 적는다. c2 선택 시 15절 P9·P11 판정을 "툴팁 `longName`만, 로딩 중에도 칩은 렌더"로 바꾼다.

### (d) 행 전체 클릭 영역

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| d1 (추천) | stretched link: 이름을 `Link`로 하고 `after:absolute after:inset-0`로 `li` 전체를 클릭 영역으로. 우측 화살표는 장식(`aria-hidden`). 버튼 제거 | 행 전체 클릭, 새 탭 열기·링크 의미(이동이므로 링크가 맞다), 탭 정지점 행당 1개, 터치 영역 행 전체(높이 ≥ 64px, 계산값 아래) | `navigate` 호출 대신 `Link`(같은 `to`·`search`)로 바뀜 → 구조 변경. 호버·포커스 스타일을 `li`에 둬야 함 |
| d2 | 화살표 `Button` 유지, `aria-label`만 개선 | 최소 변경 | 행을 눌러도 반응 없음(home.md 문제). 터치 40px |
| d3 | `li` 전체에 `onClick` | 구조 단순 | 키보드·AT 불가, 링크 의미 없음. 비추천 |

추천: d1. 이동 목적지·쿼리(`/backtesting?presetId={id}`)는 동일하며 라우트·로직은 바뀌지 않는다. 사용자가 d2를 고르면 5.2절의 "대안" 줄을 따른다.

### (e) 로딩 표시

| 안 | 내용 | 추천 |
|---|---|---|
| e1 (추천) | 로딩 표시 없음. 정적 데이터를 즉시 렌더. `useGetEtfInfos`·`isLoading`·`CustomSpinner`·`useId` 제거 (c1과 함께) | 기본 |
| e2 | c2 선택 시: 칩은 즉시 렌더, 툴팁만 데이터 도착 후 활성(스켈레톤 없음) | c2일 때 |
| e3 | 스켈레톤(`h-5 w-12 rounded-full bg-muted animate-pulse`) | 비추천: 기다릴 데이터가 없는데 가짜 로딩을 보이게 된다 |

### (f) 그 외 지점 (사용자 확인 권장)

- f1 칩 순서: 데이터 순서 그대로(비중 내림차순이 아닌 성장 중심형 `QQQ 40 / VTI 20 / VXUS 30 / TLT 10` 포함). 백테스트 폼이 채우는 순서와 같아 혼동이 없다. 비중순 정렬은 별도 제안(추천 안 함).
- f2 목록 순서: 위험도가 섞여 있다(MEDIUM, VERY_HIGH, MEDIUM, VERY_LOW, LOW, HIGH). 위험도순 정렬은 데이터 배열 변경(금지) 또는 컴포넌트 정렬이라 이번 범위에서 하지 않는다. 추가 제안으로만 적는다.
- f3 헤딩: 이름을 `h3`로 둔다(섹션 `h2` 아래). 기존에 `h3`가 없어 시각 크기는 `text-base font-medium` 고정으로 현재 `p.font-medium`과 같다.

## 4. 문제 목록

| ID | 위치 | 문제 | 사용자 영향 | 개선 | 우선순위 | 난이도 |
|---|---|---|---|---|---|---|
| H5-1 | `portfolioPresets.tsx` Badge | 5단계가 3모양으로 접힘 | 안전/매우 안전, 위험/매우 위험 구분 불가 | 점 게이지(5.3) | 높음 | 컴포넌트 구조 |
| H5-2 | 같은 곳 | 위험도가 `destructive`(오류색) | 등급이 오류로 읽힘, 대비 4.24:1 이하(추정) | 중립 `outline`(a1) | 높음 | 스타일 |
| M1-1 | 티커 | `[ VTI ]`, 비중 없음 | 구성 비중 파악 불가, 스크린리더 "대괄호" | 칩 `VTI 60%`(6절) | 중간 | 구조 |
| M1-2 | 티커 툴팁 | 키보드·터치 불가, 내용 과다 | 정보 격차 | 제거(c1) | 중간 | 구조 |
| M1-3 | 화살표 버튼 | 6개 모두 같은 이름 | 목록에서 구별 불가 | `{이름} 백테스트 시작` | 높음 | 문구 |
| M1-4 | 행 | 버튼 40px만 클릭 | 행 눌러도 반응 없음 | stretched link(d1) | 중간 | 구조 |
| M1-5 | 로딩 | 정적 데이터인데 스피너 | 불필요한 빈 칸/0×0 | 로딩 제거(e1) | 중간 | 구조 |
| M1-6 | 설명 | `text-xs` | 모바일 가독성 | `text-sm` | 낮음 | 스타일 |
| M1-7 | key | `preset.name` | 이름 변경 시 키 변동 | `preset.id` | 낮음 | 스타일 |

높음 3개(H5-1, H5-2, M1-3).

## 5. 행 구조 명세

### 5.1 파일 전체 구조 (import 정리 포함)

- 제거: `useGetEtfInfos`, `useId`, `useNavigate`, `CustomSpinner`, `CustomTooltip`, `Button`, `PortfolioPreset` 타입, `handlePresetClick`(c1·d1 선택 시).
- 추가: `Link`(`@tanstack/react-router`), `riskDisplay`·`formatWeightPercent`·`presetLinkLabel`(`./portfolioPresetsModel`).
- 유지: `Badge`(수정 없이 사용), `ArrowRight`·`Layers`, `PORTFOLIO_PRESETS`.
- 바깥 카드 컨테이너와 제목 줄은 **그대로**(`rounded-xl`은 M-3). `ul`만 `divide-y divide-border`로 바꾼다.

### 5.2 DOM·클래스 (c1+d1 기준)

```
section 카드: div.flex.flex-col.w-full.bg-card.rounded-xl.border.border-border.p-6   (변경 없음)
  제목 줄: 변경 없음 (Layers + h2 "추천 포트폴리오")
  <ul className="divide-y divide-border">
    <li key={preset.id}
        className="group relative flex items-center justify-between gap-3 rounded-lg p-3 transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-base font-medium text-foreground">
            <Link to="/backtesting" search={{ presetId: preset.id }}
                  aria-label={presetLinkLabel(preset.name)}
                  className="outline-none after:absolute after:inset-0 after:rounded-lg">
              {preset.name}
            </Link>
          </h3>
          <Badge variant="outline" role="img" aria-label={risk.ariaLabel} className="gap-1.5">
            <span aria-hidden="true" className="flex items-center gap-0.5">
              {5칸: <span key={i} className={i < risk.level ? "size-2 rounded-full bg-foreground" : "size-2 rounded-full border border-muted-foreground"} />}
            </span>
            {risk.label}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{preset.description}</p>
        <ul aria-label="구성 종목과 비중" className="flex flex-wrap items-center gap-1.5">
          <li key={asset.symbol} className="rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground">
            <span className="font-medium">{asset.symbol}</span>{' '}
            <span className="text-muted-foreground">{formatWeightPercent(asset.weight)}</span>
          </li>
        </ul>
      </div>
      <ArrowRight aria-hidden="true" className="size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
    </li>
  </ul>
```

- `risk = riskDisplay(preset.riskType)`. 점 5칸은 `Array.from({ length: 5 })` 또는 상수 배열로 만든다(`key`는 인덱스 허용: 정적 길이 5).
- 클래스 근거: Button `rounded-full` 규칙과 무관(버튼 제거). `rounded-lg`는 hover·포커스 링 모양(카드 규칙 `rounded-lg`와 맞음). `h-5` 배지 높이·`text-xs`는 `Badge`가 제공(수정 없음). 무채색 하드코딩·`style={{}}` 없음(`bg-foreground`, `border-muted-foreground`, `bg-muted`, `bg-card`, `border-border`, `ring-ring`은 모두 토큰).
- 점 모양: 채움 = `bg-foreground`(#191c1f), 비움 = **속이 빈 원** `border border-muted-foreground`(#505a63). 채움/비움이 색이 아니라 모양(속이 찬 점/빈 점)으로도 구분된다. `size-2`(8px) 안에 border 1px를 포함(preflight `box-border`, 가설).
- 설명 `text-sm`(14px)으로 상향. 줄 수 제한(`line-clamp`)은 하지 않는다(내용 잘림 방지).
- 링크 이름: `aria-label`은 보이는 이름(`preset.name`)으로 시작하므로 WCAG 2.5.3(Label in Name)을 지킨다.
- 포커스 표시: 링크 자체의 outline은 끄고(`outline-none`) `li`에 `ring-2 ring-ring`을 준다. `--ring #494fdf`는 흰 카드 대비 6.05:1(계산값). `has-[:focus-visible]`는 키보드 포커스에서만 켜진다(가설: 마우스 클릭 후에는 안 보임).
- stretched link 겹침: `li`가 `relative`이고 `after`가 `absolute inset-0`이므로 칩·설명·배지 위를 덮는다. 칩·배지는 상호작용 요소가 아니라 충돌이 없다. `elementFromPoint`로 확인한다(15절 P6).
- 호버: `hover:bg-muted`(#f4f4f4). 칩은 `bg-card`(흰색)로 남아 호버 시 배경 위에서 윤곽이 보인다. `CardTicker`의 호버 반전(`hover:bg-foreground`)은 클릭 대상 칩용이라 비클릭 칩에는 쓰지 않는다.
- 대안(d2 선택 시): `Link` 대신 기존 `Button size="icon"` 유지, `aria-label={presetLinkLabel(preset.name)}`만 바꾸고 `li`는 `p-2 border-b last:border-b-0` 그대로, 5.3·6절만 반영.

### 5.3 위험도 단계 표 (`riskDisplay`)

| RiskType | 단계 | 라벨(`riskTypeToKorean`) | 채움 점 | 빈 점 | `aria-label` |
|---|---|---|---|---|---|
| `VERY_LOW` | 1 | 매우 안전 | 1 | 4 | `위험도 5단계 중 1단계, 매우 안전` |
| `LOW` | 2 | 안전 | 2 | 3 | `위험도 5단계 중 2단계, 안전` |
| `MEDIUM` | 3 | 보통 | 3 | 2 | `위험도 5단계 중 3단계, 보통` |
| `HIGH` | 4 | 위험 | 4 | 1 | `위험도 5단계 중 4단계, 위험` |
| `VERY_HIGH` | 5 | 매우 위험 | 5 | 0 | `위험도 5단계 중 5단계, 매우 위험` |

- 배지 클래스는 모두 같다: `Badge variant="outline"`(`border-border text-foreground`) + `gap-1.5`. 단계별 클래스 차이는 점 채움 수뿐이다.
- 라벨 문자열은 `riskTypeToKorean`(수정 없음)에서 가져온다.
- 대비(계산값, 흰 `#ffffff` 카드 기준; `--foreground #191c1f` 상대휘도 0.0114, `--muted-foreground #505a63` 0.0991, `--border #e2e2e7` 0.7629):
  - 배지 글자 `text-foreground` 대 카드: 17.1:1. 호버 `#f4f4f4`(휘도 ≈ 0.905) 위: 약 15.5:1 (계산값)
  - 채운 점(`bg-foreground`) 대 카드: 17.1:1 (WCAG 1.4.11 비텍스트 3:1 통과)
  - 빈 점 테두리(`muted-foreground`) 대 카드: 7.04:1 통과. (`bg-border`로 채우면 1.29:1로 실패해 쓰지 않는다)
  - 배지 테두리 `border-border` 대 카드: 1.29:1이지만 정보를 담지 않는 장식이다(글자·점이 정보)
- `role="img"`로 자식(점·글자)은 하나의 이미지로 묶이고 이름은 `aria-label`이 정한다(가설: 스크린리더가 `이미지` 낱말을 덧붙일 수 있다).

### 5.4 높이·폭 (계산값)

- 카드 폭(375px 기준) = 375 − 32(`PageContainer p-4`) − 48(카드 `p-6`) − 2(border) = 293px. `li p-3` → 내부 269px. 화살표 24 + `gap-3` 12 → 텍스트 열 233px.
- 이름 줄: `3펀드 포트폴리오`(16px, 약 130px) + gap 8 + 배지(점 5×8 + 간격 4×2 + gap 6 + 글자 `매우 위험`≈50 + px 16 + 테두리 2 ≈ 122px) ≈ 260px > 233px → `flex-wrap`으로 배지가 아래 줄로 내려간다(허용). 배지는 `whitespace-nowrap`라 쪼개지지 않는다.
- 칩 `VXUS 30%` ≈ 84px(글자 62 + px 20 + 테두리 2, 추정) → 4개는 233px 안에서 2줄(줄당 2~3개). 줄 간격 `gap-1.5`(6px).
- `li` 최소 높이: 이름 줄 24 + gap 6 + 설명 ≥ 20 + gap 6 + 칩 줄 ≥ 26 + 패딩 24 ≈ **106px**(설명 1줄·칩 1줄 기준, 계산값). 터치 영역이 행 전체이므로 44px 이상.

## 6. 티커 칩·비중 명세

### 6.1 `CardTicker`와의 일관성 (코드 확인 `cardTicker.tsx` 11행)

| 속성 | `CardTicker` | 추천 포트폴리오 칩 | 다른 이유 |
|---|---|---|---|
| 모양 | `rounded-full border border-border` | 같음 | |
| 색 | `text-foreground bg-card` | 같음 | |
| 글자 | `text-sm` | `text-sm` 같음 | |
| 여백 | `px-3 py-1` | `px-2.5 py-0.5` | 한 행에 최대 4개 + 비중이 붙어 길어지므로 한 단계 줄임 |
| 호버 | `hover:bg-foreground hover:text-background cursor-pointer` | 없음 | 클릭 대상이 아님(행 전체가 링크) |
| 내용 | 티커만 | 티커(`font-medium text-foreground`) + 비중(`text-muted-foreground`) | 비중 정보 |

비중 글자색 `muted-foreground` 대 흰 칩 7.04:1(계산값). 티커·비중은 글자 굵기와 색 두 가지로 구분하며, 읽는 순서는 "VTI 60%"다(`{' '}`로 공백을 남김. flex 컨테이너의 공백 삭제를 피하려고 칩 `li`에는 `flex`를 쓰지 않는다).

### 6.2 비중 표기 규칙 `formatWeightPercent(weight: number | null | undefined): string`

- 입력은 0~1 비율(`PortfolioAssetReqDTO.weight`).
- 규칙: 유한한 0 이상 수 → `Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(Math.abs(weight * 100)) + '%'`. 그 외(NaN·Infinity·음수·null·undefined) → `-`.
- `Math.abs`는 `-0`이 `-0%`로 나오는 것을 막기 위한 것이다(음수는 앞에서 `-` 처리되므로 값은 바뀌지 않는다).
- 합계 100%를 넘기거나 모자라도 정규화하지 않고 입력값 그대로 표기한다(데이터 규칙은 14절 방어 규칙).

## 7. 상태별 표

| 상태 | 화면 |
|---|---|
| 정상(정적 데이터) | 로딩 없이 첫 렌더에 6개 행 전체 표시. 네트워크 상태와 무관 |
| `etfInfos` 로딩·오류 | **화면에 영향 없음**(c1·e1에서는 훅 자체를 쓰지 않는다). 스피너·스켈레톤·오류 문구 없음 |
| (c2 선택 시) `etfInfos` 로딩·오류·종목 없음 | 칩은 정상 렌더, 툴팁만 `disable`(내용 없음). 오류 문구 없음 |
| `PORTFOLIO_PRESETS` 빈 배열(현재 없음) | `ul`이 비어 카드는 제목만 남는다. 별도 빈 상태 UI는 만들지 않는다(정적 데이터라 발생하지 않음, 테스트로 6개 이상 보장 안 함) |
| 비중 합이 1이 아님(현재 없음) | 칩은 입력값 그대로 표기, 경고 UI 없음. 데이터 오류는 15절 P10의 단위 테스트가 잡는다 |
| 비중이 유효하지 않음(NaN·음수) | 해당 칩의 비중만 `-`(`VTI -`). 칩과 행은 유지 |
| 긴 이름·긴 설명 | 이름 줄은 `flex-wrap`으로 배지가 내려간다. 설명은 줄바꿈(말줄임 없음). `min-w-0`으로 부모 넘침 방지 |
| 티커 4개(성장 중심형) | 800px 한 줄(약 4×80+3×6 ≈ 340px, 추정), 375px 2줄 |
| 티커 2개(게으른 포트폴리오) | 한 줄 |
| 키보드 | Tab으로 행당 링크 1개(6개)만 정지. 칩·배지는 정지하지 않음. Enter로 이동 |
| 호버/포커스 | 행 배경 `bg-muted`, 화살표 오른쪽 2px 이동. 키보드 포커스 시 행 외곽 `ring-2 ring-ring` |

## 8. 문구 확정안

| 위치 | 문구 / 템플릿 |
|---|---|
| 섹션 제목 | `추천 포트폴리오` (변경 없음) |
| 링크 `aria-label` | `` `${preset.name} 백테스트 시작` `` (예: `3펀드 포트폴리오 백테스트 시작`) |
| 위험도 `aria-label` | `` `위험도 5단계 중 ${level}단계, ${label}` `` |
| 칩 목록 `aria-label` | `구성 종목과 비중` |
| 칩 텍스트 | `{티커} {비중}` (예: `VTI 60%`, `BND 12.5%`) |
| 화살표 | 문구 없음(장식, `aria-hidden="true"`) |
| 로딩·오류·빈 상태 | 없음(정적 데이터) |

## 9. 예시 표 (테스트로 옮길 입력 → 출력)

파일: `src/components/home/portfolioPresetsModel.test.ts`, 대상: `portfolioPresetsModel.ts`(신규 순수 함수, React·DOM 불필요). `utils.test.ts`의 `it.each` 형식을 따른다.

### 9.1 `formatWeightPercent`

| ID | 입력 | 출력 | 비고 |
|---|---|---|---|
| W1 | `0.6` | `60%` | |
| W2 | `0.3` | `30%` | 부동소수 `30.000000000000004` 노출 없음 |
| W3 | `0.1` | `10%` | |
| W4 | `0.25` | `25%` | |
| W5 | `0.15` | `15%` | |
| W6 | `1` | `100%` | |
| W7 | `0.125` | `12.5%` | |
| W8 | `0.3333` | `33.3%` | |
| W9 | `0.07` | `7%` | `7.000000000000001` |
| W10 | `0.29` | `29%` | `28.999999999999996` |
| W11 | `0` | `0%` | `-0` 방지 |
| W12 | `0.0004` | `0%` | 반올림해 0 |
| W13 | `-0.1` | `-` | |
| W14 | `NaN` / `Infinity` / `undefined` / `null` | `-` | |

### 9.2 `riskDisplay(riskType)` → `{ level, label, ariaLabel }`

| ID | 입력 | level | label | ariaLabel |
|---|---|---|---|---|
| R1 | `RiskType.VERY_LOW` | 1 | `매우 안전` | `위험도 5단계 중 1단계, 매우 안전` |
| R2 | `RiskType.LOW` | 2 | `안전` | `위험도 5단계 중 2단계, 안전` |
| R3 | `RiskType.MEDIUM` | 3 | `보통` | `위험도 5단계 중 3단계, 보통` |
| R4 | `RiskType.HIGH` | 4 | `위험` | `위험도 5단계 중 4단계, 위험` |
| R5 | `RiskType.VERY_HIGH` | 5 | `매우 위험` | `위험도 5단계 중 5단계, 매우 위험` |
| R6 | 5개 전체 | level 값이 서로 다름(1~5 전부) | | 5개 `ariaLabel`이 모두 다름 |

### 9.3 `presetLinkLabel(name)`

| ID | 입력 | 출력 |
|---|---|---|
| L1 | `3펀드 포트폴리오` | `3펀드 포트폴리오 백테스트 시작` |
| L2 | `100% 주식형` | `100% 주식형 백테스트 시작` |
| L3 | `PORTFOLIO_PRESETS` 6개 전체 | 6개 결과가 모두 다름(중복 없음) |

### 9.4 데이터 방어 테스트(읽기 전용 import)

| ID | 검사 | 통과 |
|---|---|---|
| D1 | `PORTFOLIO_PRESETS` 각 `assets`의 `weight` 합 | `Math.abs(sum - 1) < 1e-9` |
| D2 | `PORTFOLIO_PRESETS`의 `id` 중복 | 없음 |
| D3 | 각 프리셋 `riskType`이 `riskDisplay`로 변환 가능(level 1~5) | 6개 모두 통과 |

### 9.5 목록 렌더 기대(수동 확인, 6절 기준)

| 프리셋 | 위험도 배지 | 칩(순서 그대로) |
|---|---|---|
| 3펀드 포트폴리오 | 3칸 보통 | `VTI 60%` `VXUS 30%` `BND 10%` |
| 100% 주식형 | 5칸 매우 위험 | `VTI 50%` `QQQ 30%` `VXUS 20%` |
| 게으른 포트폴리오 | 3칸 보통 | `VTI 50%` `BND 50%` |
| 은퇴자 안전형 | 1칸 매우 안전 | `BND 60%` `VTI 25%` `VXUS 15%` |
| 채권 중심형 | 2칸 안전 | `BND 50%` `TLT 20%` `IEF 30%` |
| 성장 중심형 | 4칸 위험 | `QQQ 40%` `VTI 20%` `VXUS 30%` `TLT 10%` |

## 10. 800px·375px 검증 기준

측정 대상 카드: 제목 `추천 포트폴리오`를 가진 `div.bg-card.rounded-xl`. 375px 판정은 **카드 단위**이며 페이지 `scrollWidth`는 M-2 요인이 섞이므로 제외한다(h-3 02 10.2절과 같은 원칙).

| 기준 | 800px 통과 조건 | 375px 통과 조건 | 측정 방법 |
|---|---|---|---|
| 카드 가로 넘침 | `scrollWidth <= clientWidth` | 같음(clientWidth ≈ 293, 계산값) | DevTools 콘솔 |
| 행 가로 넘침 | 6개 `li` 모두 `scrollWidth <= clientWidth` | 같음 | 콘솔: `[...card.querySelectorAll(':scope > ul > li')]` |
| 배지 잘림 없음 | 배지 `scrollWidth <= clientWidth`(`Badge`가 `overflow-hidden`이라 잘림은 이 값으로 드러남) | 같음 | 콘솔 |
| 칩 잘림·넘침 없음 | 칩 우측 ≤ 칩 `ul` 우측 + 1px | 같음 | `getBoundingClientRect()` |
| 이름 줄 | 6개 모두 이름·배지가 한 줄(헤더 줄 높이 ≤ 28px, 추정) | 배지가 내려가도 허용. 이름이 잘리지 않음(`scrollWidth <= clientWidth`) | 콘솔·스크린샷 |
| 칩 줄 수 | 모두 1줄(성장 중심형 4개 포함, 추정) | 4개 행은 2줄까지 허용(3줄 이상이면 실패) | 스크린샷 |
| 행 높이(터치 대상) | 각 `li` 높이 ≥ 64px | ≥ 64px | 콘솔 `offsetHeight` |
| 링크 클릭 영역 | `li`의 중심·네 모서리 안쪽 4px 지점에서 `document.elementFromPoint`가 해당 행의 `a` 또는 그 자손 | 같음 | 콘솔 |
| 설명 글자 | 계산된 `font-size` 14px | 14px | Computed 스타일 |
| 텍스트 겹침 | 없음 | 없음(이름·배지·설명·칩이 서로 겹치지 않음) | 스크린샷 |
| 화살표 | 우측 정렬, 행 안 | 우측, `shrink-0`으로 찌그러지지 않음(24×24) | 콘솔 |

- 800px는 Home 데스크톱 검증 폭이다. 800px에서 사이드바 폭 때문에 카드 폭이 달라질 수 있으므로(추정, H-1 레이아웃 미확인) 위 조건은 폭 값이 아니라 "넘침 없음·한 줄" 조건으로만 판정한다.

## 11. 구현 작업 단위 (파일 단위, 같은 파일 두 작업 금지)

| 순서 | 작업 | 수정·생성 파일 | 의존 | 내용 |
|---|---|---|---|---|
| 1 | 순수 함수·테스트(신규) | `src/components/home/portfolioPresetsModel.ts`, `src/components/home/portfolioPresetsModel.test.ts` | 없음 | `formatWeightPercent`, `riskDisplay`, `presetLinkLabel`. 9절 W/R/L/D 예시를 `it.each`로. `riskTypeToKorean`·`RiskType`은 import만 |
| 2 | 화면 | `src/components/home/portfolioPresets.tsx` | 1 | 5절 구조. 5.1 import 정리. 내부에서 새 로직·상태 추가 금지 |
| 3 | 리뷰어 교차 검토 | (수정 없음) | 1, 2 | 12절 표 |

- 1과 2는 파일이 다르지만 2가 1의 export를 쓰므로 순서대로 진행(1 뒤 2).
- 수정 금지: `src/components/ui/badge.tsx`, `ui/tooltip.tsx`, `ui/button.tsx`, `src/components/tooltip/customTooltip.tsx`, `src/lib/data/portfolioPreset.ts`, `src/lib/utils.ts`(기존·신규 모두 b1 기준), `src/interface/enum/riskType.ts`, `src/styles.css`, `src/routes/**`, `src/lib/hooks/**`, `src/components/home/` 안의 다른 파일.
- **멈추고 사용자에게 묻는 조건**: (1) 위 수정 금지 파일을 바꿔야 해결되는 문제를 만났을 때(예: Badge 높이·`overflow-hidden`이 점 게이지를 가릴 때는 className으로 해결하고, 안 되면 `Badge` 대신 같은 클래스의 `span`을 쓰되 보고) (2) `Link`의 `search` 타입 오류 등으로 라우트 정의 변경이 필요할 때 (3) 결정 지점 b2(utils 추가)·c2를 사용자가 고르지 않았는데 구현이 필요해질 때 (4) 5.2의 클래스 외 새 색·토큰이 필요할 때.
- 사용자가 (c)·(d)·(e)에서 다른 안을 고르면 5.2·7절을 해당 안으로 바꿔 구현한다(5.2 "대안" 줄 참고). (a) 또는 (b)에서 다른 안을 고르면 매니저에게 명세 갱신을 요청한다.

## 12. 검증 체크리스트 (리뷰어용)

판정은 "통과 조건"을 그대로 만족하면 통과, 하나라도 어긋나면 실패. 브라우저 확인은 Home에서 **800px 폭**과 **375px 폭**(10절). "(결정)"은 사용자가 고른 안에 맞춰 판정한다. 아래는 추천안(a1·b1·c1·d1·e1) 기준이다.

### 12.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| P1 | 위험도가 5단계 점 게이지로 표시됨 | 브라우저: 각 행 배지에서 채운 점 수(`.bg-foreground` 점)와 빈 점(`border-muted-foreground`) 수 세기. 5.3 표 대조 | 매우 안전 1, 안전 2, 보통 3, 위험 4, 매우 위험 5가 채워지고 나머지는 빈 점. 총 점 5개. 6개 행 모두 일치 |
| P2 | 위험도에서 `destructive` 제거 (결정 a) | grep `destructive` in `portfolioPresets.tsx` → 0건. 배지 `variant="outline"` | 0건. 배지 variant가 `outline` 하나. 빨강 배경·글자 없음(스크린샷) |
| P3 | 위험도 접근성 이름 | 접근성 트리: 배지 `role=img` 이름 확인. 9.2 R1~R6 단위 테스트 | 이름이 `위험도 5단계 중 N단계, 라벨`(5.3 표)과 같음. R1~R6 통과 |
| P4 | 색만으로 구분하지 않음 | 흑백(grayscale) 스크린샷에서 5단계를 점 수로 구분 가능. 빈 점이 속 빈 원 | 구분 가능. 채운 점·빈 점 모양이 다름 |
| P5 | 위험도 대비 | Computed 스타일 + 5.3 대비 계산 | 글자 `color` = `--foreground`, 점 채움 `--foreground`, 빈 점 `border-color` = `--muted-foreground`(rgb(80, 90, 99)). 모두 3:1(점)·4.5:1(글자) 이상(계산값 17.1·17.1·7.04) |
| P6 | 행 전체가 링크 (결정 d) | 브라우저: 행의 빈 영역·설명·칩·배지를 클릭 → `/backtesting?presetId={id}`로 이동. 콘솔 `elementFromPoint` 검사(10절). grep `<Link` in `portfolioPresets.tsx`, `onClick` → 0건 | 모든 지점이 이동. `a` 요소의 `href`가 `/backtesting?presetId=...`. `onClick`·`navigate` 0건 |
| P7 | 버튼(링크) 이름이 행마다 다름 | 접근성 트리의 링크 이름 6개. 9.3 L1~L3 단위 테스트 | 6개가 `{이름} 백테스트 시작` 형식으로 모두 다름. grep `포트폴리오 분석 시작` → 0건 |
| P8 | 티커 칩 표기·비중 | 브라우저: 9.5 표 대조. grep `\[ ` in `portfolioPresets.tsx`(대괄호 표기) → 0건. 9.1 W1~W14 단위 테스트 | 칩 텍스트가 9.5 표와 같음(순서·값 일치). 대괄호 0건. W1~W14 통과 |
| P9 | 티커 툴팁 제거 (결정 c) | grep `CustomTooltip`, `useGetEtfInfos`, `etfInfos`, `holdings`, `sectors` in `portfolioPresets.tsx` → 0건. 칩에 마우스를 올려도 툴팁 없음 | 0건, 툴팁 없음. (c2 선택 시: `CustomTooltip`만 있고 내용은 `longName` 한 줄, holdings·sectors 0건) |
| P10 | 로딩 표시 제거 (결정 e), 첫 렌더 즉시 | grep `CustomSpinner`, `isLoading`, `animate-pulse`, `useId` → 0건. 브라우저: DevTools Network에서 `getETFList` 요청을 차단한 채 새로고침 | 0건. 요청 차단·Slow 3G 상태에서도 6개 행·칩이 즉시 보임 |
| P11 | 칩 모양이 `CardTicker`와 일관 | 칩 `li` 클래스: `rounded-full border border-border bg-card text-sm text-foreground` 포함. 호버 색 반전 없음 | 클래스 일치. `cursor-pointer`·`hover:bg-foreground` 없음 |
| P12 | 설명 글자 | 설명 `p` Computed `font-size` | 14px(`text-sm`). `text-xs` 0건 |
| P13 | 키보드 | 키보드만으로: Tab → 행 링크 6개에 순서대로 포커스, Enter로 이동. 칩·배지에 포커스 없음 | 탭 정지점이 6개(카드 안). 포커스 시 행 외곽 링 보임(box-shadow에 `rgb(73, 79, 223)` 포함). 링이 카드 안에서 잘리지 않음(스크린샷) |
| P14 | 행 구조·시맨틱 | 접근성 트리: 이름 `heading level 3`, 칩 목록 `list`(이름 `구성 종목과 비중`), 화살표 아이콘은 트리에 없음. grep `aria-hidden` | 구조 일치. 칩 목록 항목 수 = 프리셋 티커 수 |
| P15 | `key` | grep `key={preset.id}`; `key={preset.name}` → 0건 | 일치 |
| P16 | 호버 | 브라우저: 행에 마우스 → 배경 `--muted`, 화살표 오른쪽 2px(translate). 클릭 가능한 커서 | 일치. 호버 중에도 칩·배지·설명 글자가 가독(글자색 변화 없음) |
| P17 | 800px | 10절 800px 열 | 전 항목 통과 |
| P18 | 375px (카드 단위) | 10절 375px 열 | 전 항목 통과 |
| P19 | 데이터 방어 | 9.4 D1~D3 단위 테스트. 코드에서 비중 합을 정규화하거나 경고 UI를 만드는 코드 없음 | D1~D3 통과. 정규화 코드 없음 |
| P20 | 포매터 위치 (결정 b) | b1: `git diff --stat`에 `utils.ts`·`utils.test.ts` 없음, 신규 `portfolioPresetsModel.ts` 존재. grep `formatSignedPercent` in `portfolioPresets*` → 0건 | b1이면 위 조건. b2 선택 시 `utils.ts`는 `+` 줄만(기존 함수 diff 0)·`utils.test.ts`에 추가 |
| P21 | 새 토큰·하드코딩 없음 | grep `style=\{\{`, `(bg\|text\|border\|ring)-(white\|black\|gray\|slate\|zinc\|neutral\|stone)`, `#[0-9a-fA-F]{3,6}` in 변경 파일 | 0건. 사용한 색 클래스가 모두 5.2에 열거된 토큰 |

### 12.2 회귀·공통

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | `badge.tsx` 미변경 | `git diff -- src/components/ui/badge.tsx` | 비어 있음 |
| G2 | `customTooltip.tsx`·`ui/tooltip.tsx` 미변경 | `git diff -- src/components/tooltip/customTooltip.tsx src/components/ui/tooltip.tsx` | 비어 있음 |
| G3 | 프리셋 데이터·`riskType.ts` 미변경 | `git diff -- src/lib/data/portfolioPreset.ts src/interface/enum/riskType.ts` | 비어 있음 |
| G4 | `utils.ts` 기존 함수 diff 0 | `git diff -- src/lib/utils.ts` | b1이면 비어 있음. b2면 `-` 줄 0 |
| G5 | Home 밖 Badge 사용 화면 불변 | `git diff --stat`에 `portfolio/$id.tsx`, `capSortedTable.tsx`, `marketTrendTable.tsx`, `titleComponent.tsx` 없음. 해당 화면을 열어 배지가 이전과 같음 | diff 0, 화면 동일 |
| G6 | 카드 모서리 불변(M-3 제외) | `portfolioPresets.tsx` 바깥 카드 `div`의 `rounded-xl p-6`가 그대로 | 유지. `index.tsx`·`portfolioList.tsx` diff 없음 |
| G7 | 백테스트 진입 계약 불변 | 행 링크로 이동 후 백테스트 폼이 해당 프리셋 종목·비중으로 채워짐(예: 3펀드 → VTI 60·VXUS 30·BND 10) | 6개 프리셋 모두 정상. `routes/**` diff 없음 |
| G8 | 다른 Home 카드 불변 | `git diff --stat`에 `trendList.tsx`, `portfolioList.tsx`, `benchmarkCharts*`, `index.tsx` 없음. `useGetEtfInfos` 요청은 `trendList`·`portfolioList` 때문에 여전히 1회(캐시 공유) | diff 0 |
| G9 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G10 | 타입·린트·테스트 | `pnpm check` (tsc → eslint → design-check → vitest) | 종료 코드 0. 미사용 import 없음 |
| G11 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `portfolioPresets.tsx` 1개, 신규 `portfolioPresetsModel.ts`·`.test.ts` 2개. 그 외 없음(문서 `docs/design-review/h-5/*` 제외) |
| G12 | `console.*` 미추가 | grep `console\.` in 변경 파일 | 신규 0건 |

## 13. 확인 필요 사항

### 13.1 결정(사용자) — 3절

(a) a1 추천, (b) b1 추천, (c) c1 추천, (d) d1 추천, (e) e1 추천(c1과 함께), (f) 칩 순서·목록 순서는 현행 유지.

### 13.2 추정·가설 (구현 후 확인)

1. (가설) `Badge`의 `overflow-hidden`·`h-5`가 `size-2` 점 5개 + 라벨을 클리핑하지 않는다. 클리핑이면 10절 배지 `scrollWidth` 기준에서 걸린다.
2. (가설) Tailwind v4 `has-[:focus-visible]:ring-2`가 이 설정에서 동작한다(`button.tsx`가 `has-[>svg]`를 이미 씀).
3. (가설) `after:absolute after:inset-0` 오버레이가 `li`의 `relative` 기준으로 놓이고 칩보다 위에 그려진다(P6 `elementFromPoint`로 확인).
4. (가설) 스크린리더가 `role="img"` 배지를 `이미지` 낱말과 함께 읽을 수 있다. 문제면 `role` 대신 `sr-only` 텍스트로 바꾸는 안을 제안하되 `badge.tsx`는 건드리지 않는다.
5. (추정) 800px 폭의 카드 내부 폭(사이드바 포함)에서 이름+배지·칩 4개가 한 줄에 들어간다(계산 ≈ 340px/약 260px, 카드 내부 폭 미측정).
6. (추정) 375px에서 배지가 이름 아래로 내려가는 행이 생긴다(계산값 260px > 233px). 허용으로 둔다.
7. `has-[...]`로 `li`에 링을 두면 `divide-y`의 구분선과 링이 겹쳐 보일 수 있다(시각 확인 필요). 겹침이 거슬리면 `has-[:focus-visible]:ring-inset`을 쓴다(토큰·구조 변경 없음).
8. (가설) `Link`에 `search={{ presetId }}`를 주면 타입이 통과한다(현재 `navigate`가 같은 인자라 통과할 것으로 추정).
9. 이번 `useGetEtfInfos` 제거는 Home의 요청 수를 바꾸지 않는다는 것은 코드로 확인했으나(다른 두 컴포넌트가 같은 훅), 브라우저 Network 탭 확인은 하지 않았다.

### 13.3 `home.md` H-5·M-1 갱신 시 바꿀 문장 (이번에는 수정하지 않음)

| 위치 | 현재 문장 | 바꿀 문장 |
|---|---|---|
| H-5 개선안 1번째 줄 | `…<span> 5개 size-1.5 rounded-full, 채움은 bg-foreground, 비움은 bg-border …` | `점 5개(size-2). 채움은 bg-foreground, 비움은 속 빈 원 border border-muted-foreground(bg-border는 흰 배경 1.29:1이라 쓰지 않음). Badge variant="outline"에 gap-1.5, role="img" aria-label="위험도 5단계 중 N단계, 라벨".` |
| H-5 개선안 "배지 variant는 secondary 하나로 통일하거나…" | 같음 | `5단계 모두 outline 하나로 통일한다. destructive는 쓰지 않는다(확인 사항 9 해결).` |
| 4절 확인 사항 9 | `위험도 표시에서 의미색 destructive를 계속 쓸지.` | `(해결: 사용자 결정 후) 위험도는 중립 outline + 점 게이지로 표시하고 destructive를 쓰지 않는다.` |
| M-1 문제 "툴팁은 마우스 호버 전제 (추정)" | 같음 | `툴팁에는 longName·holdings·sectors가 들어 있고 트리거 span에 tabIndex가 없어 키보드·터치로 열 수 없다(코드 확인).` |
| M-1 문제 "로딩 중 티커 자리에 CustomSpinner…" | 같음 | `티커·비중은 정적 데이터인데 etfInfos 로딩 중 스피너로 가린다(코드 확인). 스피너는 크기 클래스가 없어 0×0일 수 있다(추정).` |
| M-1 개선안 칩 | `rounded-full border border-border px-2 py-0.5 text-xs …`, `VTI 60%` 형식, 툴팁 유지 | `rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground. 티커 font-medium + 비중 text-muted-foreground. 비중은 formatWeightPercent(0.6 → 60%, 12.5% 허용). 툴팁 제거.` |
| M-1 개선안 `aria-label` | `` `${preset.name} 백테스트 시작` `` 줄 | `행 전체를 stretched Link로 만들고(이름 링크 + after:absolute after:inset-0) aria-label을 ${preset.name} 백테스트 시작으로.` |
| M-1 개선안 스켈레톤 | `h-5 w-12 rounded-full bg-muted animate-pulse 스켈레톤` | `삭제: 로딩 표시 없이 정적 데이터를 즉시 렌더(etfInfos 훅 제거).` |
| M-1 개선안 설명 | `text-xs → text-sm` | 유지(반영됨) |
| 3절 E행 | `위험도 5단계 표현, 티커 칩, aria-label, 스켈레톤` | `위험도 5단계 점 게이지, 티커 칩(비중), 행 링크·aria-label, 로딩 제거. 신규 portfolioPresetsModel.ts` |

## 14. 추가 제안 (범위 밖, 짧게)

- 프리셋 목록을 위험도 오름차순으로 정렬하면 5단계 점 게이지가 서로 비교하기 쉽다(데이터 배열 변경이 아니라 표시 쪽 정렬로 가능하나 이번에는 하지 않음).
- `riskTypeOptions`는 사용처가 0이다(코드 확인). 정리 여부는 사용자 판단.
- `CustomSpinner`에 기본 크기가 없어 다른 화면(`portfolioList`, `trendList`)에서도 0×0일 수 있다(L-1).
- ETF 정식 이름을 사용자가 보고 싶다면 백테스트 폼 쪽 종목 선택 UI에서 보여 주는 편이 정보 위치로 맞다.
