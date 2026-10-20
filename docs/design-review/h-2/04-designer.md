# 04. designer 결과 — H-2 시장 현황 카드·평가액 디자인 명세

- 작성: designer (2026-10-19)
- 근거(우선순위 순): `summary.md` [승인 1] 9개 항목 > `02-planner.md` R1~R15 > `03-manager-review.md` 3절 > `docs/design/home.md` H-2·M-2 > `docs/research.md`「스타일 시스템」> 코드
- 확인 수준: **코드와 계산만 봤다. 브라우저·스크린리더는 보지 않았다.** 확인하지 못한 동작은 (추정)/(가설), 수치 계산은 (계산값)으로 표시한다.
- 이 문서는 명세다. 코드·`home.md`·`research.md`는 고치지 않았다.

## 1. 요약

1. **카드 구조를 2줄 변동(1줄 %, 2줄 금액) + 아이콘 + 방향 낱말로 바꾸고, 툴팁은 쓰지 않는다(R8 = 부제 흡수).** `CustomTooltip`은 한 줄도 바꾸지 않으므로 Home 밖 Tab 순서는 구조적으로 불변이다.
2. **방향은 "화면에 표시된 % 문자열"의 부호로 판정한다(R4).** 문자열 첫 글자가 `+`/`-`/숫자인지로 상승·하락·보합을 정하므로 반올림 0(원값 +0.004)이 초록·빨강으로 칠해질 수 없다.
3. **대비는 새 토큰 없이 통과한다(계산값).** `green-700` 5.02:1(card) / 4.56:1(hover:bg-muted), `red-700` 6.47 / 5.88, `muted-foreground` 7.04 / 6.40. 4.5:1 미달 없음. 단 `green-700`의 hover 여유가 0.06이라 7절에 메모를 남겼다.

## 2. 현재 코드 상태 (코드 확인, `trendList.tsx` / `portfolioList.tsx`)

- 가격 `{adj_close.toFixed(2)} $`, 변동 `{+}{change.toFixed(2)}$`, 색 `getChangeColor(원값)`: 상승 `text-green-600`, 하락 `text-destructive`, 0은 `text-muted-foreground`.
- `longName`·가격에 `CustomTooltip`(트리거 `span`, `tabIndex` 없음, `cursor-help`).
- 부제 `{baseDateLabel} 종가 · 전일 대비 (미국 시장 마감 기준)`. `baseDate`는 첫 종목의 최신 날짜.
- 평가액 `formatWithCommas(Number(finalAmount).toFixed(2))` + `{' '}$`. `formatWithCommas`는 `toLocaleString('ko-KR')`이라 `"1234.00"`을 `1,234`로 만든다(추정: 기본 최대 소수 3자리). 화면은 `1,234 $`로 보일 것(브라우저 미확인).

## 3. 카드 구조 명세 (R1~R7, R9, R10, R11, R14)

### 3.1 헤더(제목 + 부제)

기존 `h2`(`text-xl font-medium text-foreground tracking-tight`)와 래퍼 `flex flex-col gap-1`을 유지한다. `baseDateLabel`이 있을 때만 아래를 렌더한다(현행 조건 유지).

| 줄 | 조건 | 클래스 | 문구(확정) |
|---|---|---|---|
| 부제 1 | 항상 | `text-sm text-muted-foreground` | `{YYYY-MM-DD} 수정 종가 · 전일 대비` |
| 부제 2 | 항상 | 위와 같음 | `배당·분할을 반영해 조정한 가격 · 미국 시장 마감 기준` |
| 부제 3 | R10 해당 종목이 1개 이상 | 위와 같음 | `일부 종목은 기준일이 달라 카드에 날짜를 표시했습니다.` |
| 부제 4 | R11 해당 종목이 1개 이상 | 위와 같음 | `일부 종목은 직전 거래일 데이터가 없어 비교한 날짜를 표시했습니다.` |

- `<p>` 4개를 각각 별도로 둔다(한 `<p>` 안에서 `<br>` 금지). 부제 1·2는 한 문단으로 합치지 않는다(375px에서 줄바꿈 위치 통제).
- `{YYYY-MM-DD}`는 **모든 종목 최신 날짜 중 가장 늦은 날짜**(기준일)다. 형식은 현행 `toISOString().slice(0, 10)`(UTC) 유지.
- "수정 종가"는 부제 1에 노출되고, 설명(배당·분할 반영)은 부제 2에 상시 노출된다. 툴팁 없음.

### 3.2 카드(`li`)

`li` 클래스는 현행 그대로 유지한다: `flex w-[320px] flex-col gap-4 bg-card rounded-lg p-4 border border-border flex-shrink-0 flex-grow-0 hover:bg-muted transition-colors duration-200`. 카드 폭 `w-[320px]` 유지. 내용 폭 = 320 - 32(`p-4`) - 2(border) = 286px (계산값).

카드 안 순서(위에서 아래):

```
li
├─ A. 이름 블록   div.flex.flex-col
│   ├─ span.font-semibold.text-lg                      {symbol}
│   └─ p.text-sm.text-muted-foreground.break-words.min-h-5   {longName}   (툴팁 없음)
├─ B. 값 블록     div.flex.flex-col.gap-1
│   ├─ B1. div.flex.items-start.justify-between.gap-3
│   │   ├─ 가격(좌)  div.min-w-0.break-words
│   │   │   ├─ span.sr-only                            "수정 종가 "
│   │   │   └─ span.text-lg.font-semibold.tabular-nums {formatUsd(latest.adj_close)}
│   │   └─ 변동(우)  div.flex.shrink-0.flex-col.items-end.text-right.tabular-nums  + 방향 색 클래스
│   │       ├─ span.flex.items-center.gap-1.text-lg.font-medium
│   │       │   ├─ {Icon} className="size-4 shrink-0" aria-hidden="true"   (방향 없음이면 렌더 안 함)
│   │       │   ├─ span.sr-only                        방향 낱말(3.4)
│   │       │   └─ span                                {formatSignedPercent}
│   │       └─ span.text-sm                            {formatSignedUsd}
│   └─ B2. p.text-xs.text-muted-foreground             R10/R11 해당할 때만 (3.5)
```

- 금액·% 줄은 `tabular-nums`로 자릿수 정렬(Pretendard가 지원하지 않으면 효과 없음 — 가설. 깨지지 않는 선택이라 유지).
- B2는 B1과 `gap-1`(4px)로 붙인다. B2가 없는 카드는 B1만 있다. `li`가 `items-stretch` 부모(`ol`) 안에 있어 카드 높이는 같다(현행 유지).
- 이름 블록의 `longName`은 한 줄 말줄임(`truncate`)을 쓰지 않고 줄바꿈한다. 숨는 정보가 없어서 툴팁이 필요 없다(R8 근거).
- `longName`이 아직 없을 때(`etfList` 로딩 중) `min-h-5`(20px = `text-sm` 줄 높이)로 높이 튐을 줄인다(추정).

### 3.3 아이콘

| 방향 | lucide 이름 | 클래스 | 접근성 |
|---|---|---|---|
| 상승 | `ArrowUp` | `size-4 shrink-0` | `aria-hidden="true"` |
| 하락 | `ArrowDown` | 〃 | 〃 |
| 보합(반올림 0 포함) | `Minus` | 〃 | 〃 |
| 방향 판정 불가(`-`) | 아이콘 없음 | — | — |

- 같은 `lucide-react`에서 가져온다(이 파일이 이미 `ChevronLeft/Right`를 가져옴). 새 라이브러리 없음. 크기 `size-4`(16px)는 home.md H-2 개선안과 같다.
- 색은 아이콘에 따로 주지 않고 부모의 `text-*`를 상속(`currentColor`).
- lucide가 기본으로 `aria-hidden`을 붙이는지는 버전마다 다를 수 있어(가설) 명시적으로 `aria-hidden="true"`를 쓴다.

### 3.4 방향 판정과 스크린리더 낱말

**방향 판정 규칙(R4, 단일 기준).** `formatSignedPercent`가 반환한 문자열 `p`로 정한다.

| `p` | 방향 | 색 클래스 | 아이콘 |
|---|---|---|---|
| `'-'` (계산 불가) | 판정 불가 | `text-muted-foreground` | 없음 |
| `'+'`로 시작 | 상승 | `text-green-700` | `ArrowUp` |
| `'-'`로 시작하고 `'-'`가 아님 | 하락 | `text-red-700` | `ArrowDown` |
| 그 외(`0.00%`) | 보합 | `text-muted-foreground` | `Minus` |

- 금액 줄은 같은 색을 쓴다(금액 방향이 % 방향과 달라도 색은 %를 따른다. 예: 가격 `$0.50`, 변동 +0.004 → `+0.80%` 상승, 금액 `$0.00`. 이 경우 금액 부호는 R2대로 없다).
- 색 클래스는 완전한 문자열로 매핑한다(`'text-green-700'` 등 조건 분기). 문자열 조합으로 만들지 않는다.
- 이전 `text-green-600`·`text-destructive`는 `trendList.tsx`에서 제거한다.

**스크린리더용 방향 낱말(R6, R14 부분 채택).** 변동 1줄 안의 `span.sr-only`. 화면에는 보이지 않고 접근성 트리에만 있다.

| 상황 | sr-only 문구 |
|---|---|
| 상승 | `전일 대비 상승` |
| 하락 | `전일 대비 하락` |
| 보합 | `전일 대비 변동 없음` |
| 판정 불가 | `전일 대비 비교할 수 없음` |
| R11 해당(연속 거래일 아님) | 위 문구에서 `전일 대비 `를 뺀다: `상승` / `하락` / `변동 없음` / `비교할 수 없음` (비교 날짜는 B2 `MM-DD 대비`가 읽힌다) |

- `▲`, `▼` 같은 도형 문자를 쓰지 않는다. 아이콘은 `aria-hidden`.
- **R14(카드 전체 한 문장 요약)는 선택이라 "부분 채택"으로 한다.** 가격 앞 `수정 종가 `, 변동 앞 방향 낱말을 sr-only로 두어 카드가 `VOO / 이름 / 수정 종가 $701.61 / 전일 대비 하락 -1.10% -$7.82` 순서로 읽히게 한다. `li`에 `aria-label`로 한 문장을 만드는 안은 채택하지 않는다. 이유: 화면 값과 문장이 따로 관리돼 어긋날 수 있고, `listitem`의 `aria-label`이 내부 내용을 대체해 읽는지는 스크린리더마다 달라 확인이 필요하다(가설).
- 카드는 대화형이 아니라 Tab 정지점이 없다(스크린리더 가상 커서로 읽는다).

### 3.5 R10·R11 표기

**용어.** 기준일 = 모든 종목 최신 날짜 중 가장 늦은 날짜(`maxDate`). 종목의 `latest.date`가 `maxDate`와 다르면 R10 해당. 종목의 `latest`와 `previous` 사이가 연속 거래일로 판정되지 않으면 R11 해당.

**종목별 날짜 표시 위치·문구: 카드 B2 한 줄**(`p.text-xs.text-muted-foreground`, 값 블록 아래, 폭 286px 전체 사용, 넘치면 줄바꿈).

| R10 | R11 | B2 문자열 | 비고 |
|---|---|---|---|
| 아니오 | 아니오 | (B2 없음) | 대부분의 카드 |
| 예 | 아니오 | `10-15 기준` | `latest.date`의 `MM-DD` |
| 아니오 | 예 | `10-09 대비` | `previous.date`의 `MM-DD` |
| 예 | 예 | `10-15 기준 · 10-09 대비` | 가운뎃점 앞뒤 공백 1칸 |

- 날짜는 `<time dateTime="YYYY-MM-DD">MM-DD</time>`로 감싼다(`기준`·`대비`는 `time` 밖). 연도가 `maxDate`의 연도와 다르면 `YY`가 아니라 전체 `YYYY-MM-DD`를 쓴다(연말·연초 혼동 방지).
- R11 해당 카드도 숫자(%·금액)와 방향은 그대로 보여 준다. 비교 대상이 `previous`임을 B2가 밝힌다. (대안: 변동 `-` 처리. 이번 명세는 정보를 숨기지 않는 쪽을 택했다. 7절 확인 사항 참고.)
- 헤더 부제 3·4가 이 표기를 처음 보는 사용자에게 의미를 설명한다.

**R11 연속 거래일 판정 기준 — 구현 시 확정(승인 사항). 후보와 근거 메모만 남긴다.**

| 후보 | 규칙 | 장점 | 단점 |
|---|---|---|---|
| A | `differenceInCalendarDays(latest.date, previous.date) <= 4` 이면 연속 | 코드 한 줄, 데이터·달력 불필요. 주말(금→월 3일), 월요일 휴장 3일 연휴(금→화 4일), 성금요일(목→월 4일) 통과 | 달력 간격이라 거래일 1~2개 결측(예: 화→목 2일)은 못 잡는다 |
| B | 위 한도를 5일로 | 폭풍 휴장(2012 Sandy: 금→수 5일) 등 흔치 않은 연속 휴장 통과(추정: 과거 사례 기억 기반, 미확인) | 정상 결측 1일을 놓칠 확률 증가 |
| C | NYSE 휴장일 목록으로 거래일 수 계산 | 정확 | 목록 유지·갱신 필요. 새 데이터 의존 |
| D | 같은 `latest.date`인 다른 종목들의 `previous.date` 최빈값과 다르면 비연속 | 달력 없이 "이 종목만 하루 빠졌다"를 잡음 | 전 종목이 함께 누락이면 못 잡음, 종목 수가 적을 때(추정: DEFAULT_TICKERS 개수 미확인) 불안정 |

- 근거 메모: 목적은 "전일 대비" 표기가 거짓이 되는 경우를 막는 것이다. **A를 기본으로 권장**(승인 범위의 최소 구현). D는 A로 못 잡는 하루 결측을 보완할 후보. 날짜 값의 타입(`Date` 직렬화 시 문자열일 가능성)은 확인이 필요하다(추정) — 문자열이면 `differenceInCalendarDays`에 넘기기 전에 `new Date(...)`로 바꿔 UTC 날짜 기준을 부제와 같게 맞춘다.
- 판정 결과(연속/비연속)별 화면은 위 표 하나로 정해져 있어, 기준이 바뀌어도 화면 명세는 변하지 않는다.
- 현 코드의 `.sort((pre, post) => differenceInDays(post.date, pre.date))`는 일 단위로 내림 처리된 차이를 반환한다. 날짜만 있는 데이터에서는 문제없을 것으로 보이나(추정), 구현자가 정렬을 건드릴 때 확인한다.

## 4. 상태별 표

기준 예시: VOO 최신 701.61 / 전일 709.43 (변동 -7.82). 기준일 2026-10-16, 이전 거래일 2026-10-15. "visible"은 화면 문자열, "SR"은 접근성 트리에서 읽히는 순서의 문장.

| # | 상태 | 입력 | 가격 | 1줄(%) | 2줄(금액) | 색 클래스 | 아이콘 | B2 | SR 읽기 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 상승 | QQQ 612.40 / 605.10 | `$612.40` | `+1.21%` | `+$7.30` | `text-green-700` | ArrowUp | 없음 | `수정 종가 $612.40 전일 대비 상승 +1.21% +$7.30` |
| 2 | 하락 | VOO 701.61 / 709.43 | `$701.61` | `-1.10%` | `-$7.82` | `text-red-700` | ArrowDown | 없음 | `수정 종가 $701.61 전일 대비 하락 -1.10% -$7.82` |
| 3 | 보합(변동 정확히 0) | 701.61 / 701.61 | `$701.61` | `0.00%` | `$0.00` | `text-muted-foreground` | Minus | 없음 | `수정 종가 $701.61 전일 대비 변동 없음 0.00% $0.00` |
| 4 | 보합(반올림 0) | 원값 +0.004 (701.614 / 701.610) | `$701.61` | `0.00%` | `$0.00` (`+$0.00` 금지) | `text-muted-foreground` (초록 금지) | Minus | 없음 | `… 전일 대비 변동 없음 0.00% $0.00` |
| 4b | 보합(음수 반올림 0) | 원값 -0.004 | `$701.61` | `0.00%` | `$0.00` (`-$0.00` 금지) | `text-muted-foreground` (빨강 금지) | Minus | 없음 | 위와 같음 |
| 5 | 변동 없음(데이터 1건) | latest만 있음 | `$701.61` | `-` | `-` | `text-muted-foreground` | 없음 | 없음 | `수정 종가 $701.61 전일 대비 비교할 수 없음 - -` |
| 5b | 데이터 0건 | latest 없음 | `-` | `-` | `-` | `text-muted-foreground` | 없음 | 없음 | `수정 종가 - 전일 대비 비교할 수 없음 - -` |
| 6 | 전일 0 | latest 5.00 / previous 0 | `$5.00` | `-` | `+$5.00` | `text-muted-foreground` (방향 판정 불가) | 없음 | 없음 | `수정 종가 $5.00 전일 대비 비교할 수 없음 - +$5.00` |
| 7 | R10(기준일 다름) | 종목 최신일 10-15, 기준일 10-16, 값은 1~2행 중 해당 | 해당 값 | 해당 값 | 해당 값 | 해당 방향 | 해당 방향 | `10-15 기준` | 해당 읽기 + `10-15 기준`. 헤더에 부제 3 추가 |
| 8 | R11(연속 아님) | 최신 10-16, 이전 10-09 | 해당 값 | 해당 값 | 해당 값 | 해당 방향 | 해당 방향 | `10-09 대비` | `수정 종가 … 상승 +1.21% +$7.30 10-09 대비`(방향 낱말에 `전일 대비` 없음). 헤더에 부제 4 추가 |
| 8b | R10 + R11 | 최신 10-15, 이전 10-09, 기준일 10-16 | 해당 값 | 해당 값 | 해당 값 | 해당 방향 | 해당 방향 | `10-15 기준 · 10-09 대비` | 위 + 둘 다 |
| 9 | 큰 하락(-100%) | latest 0 / previous 50 | `$0.00` | `-100.00%` | `-$50.00` | `text-red-700` | ArrowDown | 없음 | `… 하락 -100.00% -$50.00` |

- 6번 설계 판단: 전일이 0이면 %가 `-`라 R4의 "표시된 % 기준"을 적용할 수 없다. 방향을 지어내지 않고 중립 처리하되 금액 부호는 보여 준다. 확인 필요(7절).
- 5·5b의 `-`는 화면에서 읽힌 문장에 대시가 남는다. 스크린리더가 대시를 읽는지는 설정에 따라 다르다(가설). 아이콘 없는 `-`는 시각적으로 어두운 muted로 충분히 구별된다.
- 로딩·오류·결과 없음 화면(카드 목록 전체)은 M-2 범위라 이번에 바꾸지 않는다.

## 5. 문구 확정안

| 위치 | 문구 |
|---|---|
| 부제 1 | `{YYYY-MM-DD} 수정 종가 · 전일 대비` |
| 부제 2 ("수정 종가" 설명) | `배당·분할을 반영해 조정한 가격 · 미국 시장 마감 기준` |
| 부제 3 (R10) | `일부 종목은 기준일이 달라 카드에 날짜를 표시했습니다.` |
| 부제 4 (R11) | `일부 종목은 직전 거래일 데이터가 없어 비교한 날짜를 표시했습니다.` |
| 가격 sr-only | `수정 종가 ` |
| 방향 sr-only | `전일 대비 상승` / `전일 대비 하락` / `전일 대비 변동 없음` / `전일 대비 비교할 수 없음` (R11은 `전일 대비 ` 제외) |
| B2 | `MM-DD 기준` / `MM-DD 대비` / `MM-DD 기준 · MM-DD 대비` |
| (삭제) | 기존 툴팁 문구 `가장 가까운 미국 시장 마감 후 가격입니다.` — 부제 2의 `미국 시장 마감 기준`이 대신한다 |

- "종가"라는 낱말은 반드시 "수정 종가" 형태로만 쓴다(R9). 별도 대체 텍스트는 필요 없다(툴팁 삭제).

## 6. R8 방식 결정: 부제 흡수 (툴팁 제거)

**선택: Home 시장 현황 카드에서 `CustomTooltip` 사용을 없애고, 정보를 화면에 상시 노출한다.** `CustomTooltip` 컴포넌트는 수정하지 않는다.

| 비교 | opt-in 포커스(`tabIndex`) | 부제 흡수(선택) |
|---|---|---|
| 키보드 도달 | 가능(가설: Radix가 포커스로 연다) | 정보가 이미 화면에 있어 필요 없음 |
| Tab 정지점 | 카드마다 +2(이름, 가격) → 종목 수 × 2 | 증가 없음 |
| 터치 | 탭으로 열리지 않을 수 있음(가설, 미확인) | 영향 없음 |
| `CustomTooltip` 변경 | 필요(prop 추가) | 불필요 |
| Home 밖 영향 | prop 기본값을 잘못 두면 전 화면 Tab 순서가 바뀜 | 0 |
| 비용 | 포커스 링·내용 위치 검증 필요 | 부제 한 줄과 이름 줄바꿈 |

근거: 툴팁 내용이 두 가지뿐이다 — 전체 종목명(줄바꿈으로 모두 보여 줄 수 있음), 가격 설명(부제 2로 이동). 상시 노출이 키보드·터치·스크린리더 모두에 가장 단순하다.

**Home 밖 `CustomTooltip` 사용처(grep 결과, `src/` 전체)** — 모두 이번에 변경하지 않으며 Tab 순서는 불변이어야 한다.

| 파일 | 줄 | 트리거 |
|---|---|---|
| `src/components/gnb.tsx` | 87 | `div`(메뉴 아이콘+라벨), `disable={isOpen}` |
| `src/components/backtesting/portfolioMetrics.tsx` | 419, 448, 471, 494 | `InfoIcon` 등 |
| `src/components/market/cardTicker.tsx` | 10 | 티커 칩 `div` |
| `src/components/market/hotCard.tsx` | 23 | 티커 `div` |
| `src/components/home/portfolioPresets.tsx` | 60 | `[ SYMBOL ]` 텍스트 (Home이지만 이번 범위 밖) |
| `src/components/home/portfolioList.tsx` | 81 | `[ SYMBOL ]` 텍스트 (Home이지만 R12만 범위) |
| `src/components/home/trendList.tsx` | 138, 160 | **이번에 제거** |

- 추가 제안: `portfolioList`·`portfolioPresets`·`portfolioMetrics`의 툴팁도 키보드로 열 수 없다(코드 확인: `span`에 `tabIndex` 없음). 이번 범위 밖이므로 별도 항목으로 남긴다. 이때는 opt-in prop 방식이 필요할 수 있다.

## 7. 대비 (계산값)

계산식: WCAG 2.x 상대 휘도 대비비. 색 값은 `src/styles.css` light 토큰(`--card` #ffffff, `--muted` #f4f4f4, `--muted-foreground` #505a63)과 Tailwind 기본 팔레트(`green-700` #15803d, `red-700` #b91c1c)를 썼다. 스크래치 스크립트로 계산했고 `planner` 값(5.0, 6.5)과 소수 둘째 자리까지 일치한다.

| 전경색 | `bg-card` #ffffff | `hover:bg-muted` #f4f4f4 | 4.5:1 판정 |
|---|---|---|---|
| `text-green-700` #15803d (상승) | 5.02 | 4.56 | 둘 다 통과 (hover 여유 0.06) |
| `text-red-700` #b91c1c (하락) | 6.47 | 5.88 | 통과 |
| `text-muted-foreground` #505a63 (보합, 이름, 부제, B2) | 7.04 | 6.40 | 통과 |
| (참고) 기존 `text-green-600` #16a34a | 3.30 | 3.00 | 미달 → 교체 |
| (참고) 기존 `text-destructive` #e23b4a | 4.24 | 3.85 | 미달 → 교체 |
| (참고) `text-green-800` #166534 | 7.13 | 6.48 | 대안용 |

- 4.5:1 미달 없음 → hover 배경 처리 변경 불필요(M-2와 겹침 없음).
- `green-700`의 hover 배경 값 4.56은 통과이나 여유가 작다. `transition-colors duration-200` 중간 상태에서의 대비는 계산하지 않았다. 사용자가 승인한 색(`green-700`)을 바꾸지 않는다. 리뷰어가 4.5 미달로 판단하면 구현자가 임의로 바꾸지 말고 사용자 결정으로 올린다(대안: `green-800`, 계산값 7.13/6.48).
- 다크 모드: 현재 메인 콘텐츠는 light 고정이다(`research.md`). `.dark` 값(`--card` #16181a)에서 `green-700` 3.55, `red-700` 2.75는 미달이나 Home에 적용되는지 확인하지 않았다(추정: 적용 안 됨). 다크 Home을 지원하게 되면 별도 처리가 필요하다.

## 8. 최장 값 배치 (R5)

| 규칙 | 값 |
|---|---|
| 값 줄 컨테이너 | `flex items-start justify-between gap-3` (12px) |
| 좌(가격) | `min-w-0 break-words` — 폭이 모자라면 줄바꿈으로 넘침 방지 |
| 우(변동) | `shrink-0 text-right` — 축소·잘림 금지 |
| 이름 | `break-words`, 말줄임 없음, 카드 높이는 `ol`의 `items-stretch`가 맞춤 |
| 가장 긴 가격 `$1,234,567.89` | `text-lg font-semibold` 약 125~130px (추정치, 글꼴 폭 근사) |
| 가장 긴 1줄 `-100.00%` + 아이콘 | 약 100px (추정치) |
| 가장 긴 2줄 `+$1,234,567.89` (`text-sm`) | 약 105px (추정치) |
| 합계(가격 + gap 12 + 변동 최대) | 약 245~250px < 내용 폭 286px (추정치) |

- 위 폭은 글꼴 폭을 근사한 추정이며 확인 방법은 9절 R5 행(브라우저 콘솔에서 DOM 텍스트를 최장 값으로 바꿔 측정, 코드 수정 없음)이다.
- 긴 `longName`(예: 40자 이상): 줄바꿈 2~3줄. 카드가 세로로만 커지고 가로로 넘치지 않는다. `ol`이 `items-stretch`라 모든 카드가 같은 높이로 맞춘다.
- `min-w-0`·`break-words`는 가로 넘침 안전장치이고 정상 폭에서는 동작하지 않는다.

## 9. 포매터 입출력 예시 표 (R1~R3, R12)

대상: `src/lib/utils.ts`에 새로 추가하는 세 함수. 이름은 `home.md` 개선안과 맞춘다. 입력이 `null`/`undefined`/`NaN`/`±Infinity`면 모두 `-`(대시 한 글자, 하이픈-마이너스). 로케일은 숫자 구분이 환경에 의존하지 않도록 `en-US`로 고정한다(권장). 구현 방식은 자유이고 **표의 입력→출력만 기준**이다.

- `formatUsd(value)`: `$` 앞, 천 단위 쉼표, 소수 2자리 고정, 음수는 `-$`. 반올림 결과가 0이면 부호 없이 `$0.00`.
- `formatSignedUsd(value)`: 반올림 결과가 양수면 `+$`, 음수면 `-$`, 0이면 `$0.00`.
- `formatSignedPercent(value)`: `value`는 이미 퍼센트 단위 수(-1.10 = -1.10%). 소수 2자리, 반올림 결과가 양수면 `+`, 음수면 `-`, 0이면 부호 없이 `0.00%`.

| # | 함수 | 입력 | 기대 출력 | 근거 |
|---|---|---|---|---|
| F1 | formatUsd | 701.61 | `$701.61` | R1 |
| F2 | formatUsd | 1234.5 | `$1,234.50` | R1 |
| F3 | formatUsd | 1234567.891 | `$1,234,567.89` | R1 |
| F4 | formatUsd | 1234 | `$1,234.00` | R12 |
| F5 | formatUsd | 0 | `$0.00` | R1 |
| F6 | formatUsd | -0.004 | `$0.00` (`-$0.00` 금지) | R2 정신 |
| F7 | formatUsd | -1234.5 | `-$1,234.50` | R1 |
| F8 | formatUsd | 999.999 | `$1,000.00` | 반올림 올림 |
| F9 | formatUsd | 0.1 + 0.2 | `$0.30` | 부동소수 |
| F10 | formatUsd | `undefined` / `null` / `NaN` | `-` | R1 |
| S1 | formatSignedUsd | 7.82 | `+$7.82` | R2 |
| S2 | formatSignedUsd | -7.82 | `-$7.82` | R2 |
| S3 | formatSignedUsd | -0.01 | `-$0.01` | R2 |
| S4 | formatSignedUsd | 0.004 | `$0.00` (`+$0.00` 금지) | R2 |
| S5 | formatSignedUsd | -0.004 | `$0.00` (`-$0.00` 금지) | R2 |
| S6 | formatSignedUsd | 0 | `$0.00` | R2 |
| S7 | formatSignedUsd | 1234567.891 | `+$1,234,567.89` | R1+R2 |
| S8 | formatSignedUsd | -1234567.891 | `-$1,234,567.89` | R1+R2 |
| S9 | formatSignedUsd | `undefined` | `-` | R2 |
| P1 | formatSignedPercent | -7.82/709.43*100 (≈ -1.1023) | `-1.10%` | R3 |
| P2 | formatSignedPercent | 7.30/605.10*100 (≈ 1.2064) | `+1.21%` | R3 |
| P3 | formatSignedPercent | 0 | `0.00%` | R3 |
| P4 | formatSignedPercent | 0.004 | `0.00%` | R4 |
| P5 | formatSignedPercent | -0.004 | `0.00%` | R4 |
| P6 | formatSignedPercent | 100 | `+100.00%` | R5 |
| P7 | formatSignedPercent | -100 | `-100.00%` | R5 |
| P8 | formatSignedPercent | 12.3456 | `+12.35%` | 반올림 |
| P9 | formatSignedPercent | `undefined` / `NaN` | `-` | R3 |
| C1 | 변동률 계산(trendList 안, 이름 자유) | change -7.82, previous 709.43 | `-1.1023…` (그 뒤 P1) | R3 |
| C2 | 변동률 계산 | previous 0 | `undefined` → 화면 `-` | R3 |
| C3 | 변동률 계산 | previous `undefined` | `undefined` → 화면 `-` | R3 |
| C4 | 변동률 계산 | latest 0, previous 50 | `-100` → `-100.00%` | R5 |

- 경계값 `x.xx5`(예: 1.005 → `1.01`인지 `1.00`인지)는 부동소수 때문에 구현에 따라 달라질 수 있다(가설). 이번 표에서는 제외한다.
- 평가액(R12) 입력 경로: `Number(portfolio.metrics.finalAmount)` → `formatUsd`. `"1234"`→`$1,234.00`, `"1234.5"`→`$1,234.50`, `undefined`→`-`.
- 직접 실행해 대조하려면 `node --experimental-strip-types --input-type=module -e "import('./src/lib/utils.ts').then(m=>console.log(m.formatUsd(701.61)))"`를 쓸 수 있다(가설: Node 22.6+ 에서 `utils.ts` 임포트가 동작할지는 확인하지 않음. 안 되면 코드를 읽고 표와 대조).

## 10. 검증 체크리스트 (리뷰어용)

판정은 "통과 조건"을 그대로 만족하면 통과, 하나라도 어긋나면 실패. 브라우저 확인은 **800px 폭, Home**(로그인 필요 시 게스트 계정)에서 한다. 375px 모바일 검증은 사용자 결정으로 **M-2 이후로 미룬다**(이번 검증에서 하지 않으며 실패 사유가 되지 않는다).

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| R1 | 금액은 하나의 규칙(`$` 앞, 쉼표, 소수 2자리, 음수 `-$`)으로 표기 | 9절 F1~F10 표 대조. `src/lib/utils.ts`에 `formatUsd` 존재 grep. `trendList.tsx`에 `toFixed(`·`' $'`·`` `$` `` 같은 수동 포맷이 남지 않았는지 grep (`toFixed\(` 및 `\$\`` 패턴) | F1~F10 전부 일치. 가격이 화면에서 `$701.61` 형태. 수동 포맷 코드 0 |
| R2 | 변동 금액 부호 표시, 반올림 0이면 무부호 | S1~S9 대조. 브라우저: 카드 금액 줄 | S1~S9 전부 일치. `-$0.00`·`+$0.00`이 코드·화면 어디에도 나오지 않음 |
| R3 | 변동률 추가, 분모=전일, 소수 2자리, 부호 | P1~P9, C1~C4 대조. 코드에서 분모가 `previous.adj_close`인지 확인 | 전부 일치. 전일 0·없음이면 `-` |
| R4 | 방향(색·아이콘·낱말)이 표시된 % 기준 | 코드: 방향 판정이 `formatSignedPercent` 결과 문자열(3.4 표)에서 나오는지, 원값 비교(`change > 0` 등)가 색·아이콘 결정에 남지 않았는지 grep. 상태표 4·4b 행을 코드 경로로 추적 | 원값 +0.004와 -0.004가 모두 보합 색·`Minus`·`0.00%`·`$0.00`. 금액 방향과 %가 다른 카드에서 색은 %를 따름 |
| R5 | 변동 2줄(1줄 %, 2줄 금액), `w-[320px]` 유지, 최장 값도 안 넘침 | grep `w-\[320px\]`. 브라우저 800px: 모든 카드 변동이 2줄. 개발자 도구 콘솔에서 카드 텍스트를 `$1,234,567.89`·`+$1,234,567.89`·`-100.00%`로 임시 교체(코드 수정 아님)한 뒤 `li.scrollWidth <= li.clientWidth` 확인 | 모든 카드 2줄(데이터 불가 `-` 카드 포함 구조 동일). 교체 후 줄바꿈·가로 넘침 없음 |
| R6 | 화살표 3종 장식 처리, 방향이 낱말로 읽힘 | grep `ArrowUp`·`ArrowDown`·`Minus` 임포트와 `aria-hidden="true"`. 접근성 트리(Chrome DevTools Accessibility 패널)에서 한 카드 확인 | 아이콘 3종이 `lucide-react`에서 옴, `size-4`, `aria-hidden`. 트리에 `전일 대비 상승/하락/변동 없음` 텍스트가 있고 `▲▼` 도형 문자 없음. 흑백(grayscale) 캡처에서 아이콘으로 방향 구별 |
| R7 | 상승 `green-700`, 하락 `red-700`, 보합 `muted-foreground`, 대비 4.5:1 | grep `text-green-700`·`text-red-700`·`text-muted-foreground`가 `trendList.tsx` 방향 매핑에 있음. `text-green-600`·`text-destructive` 없음. 7절 표 대조 | 7절 표의 값 일치(계산값). card·hover 모두 4.5 이상. `node scripts/design-check.mjs --all` 통과 |
| R8 | 툴팁 정보를 키보드·상시로 얻음, Home 밖 Tab 순서 불변 | grep `CustomTooltip` in `trendList.tsx` → 0건(임포트 포함). `git diff --stat -- src/components/tooltip/customTooltip.tsx src/components/ui/tooltip.tsx` 비어 있음. 6절 사용처 목록과 grep 결과 일치. 브라우저에서 부제 2가 보이고 이름이 잘리지 않음 | `trendList.tsx`에 `CustomTooltip` 0건, 두 파일 diff 없음, 사용처 목록의 다른 파일 diff 없음, 부제에 `배당·분할` 문구 노출 |
| R9 | 라벨이 `수정 종가`로 데이터와 일치 | `trendList.tsx`에서 `종가` grep: 모든 줄이 `수정 종가`인지 확인. 화면 부제 1·2 확인 | 단독 `종가`(앞에 `수정` 없음) 0건. 부제 문구가 5절과 일치 |
| R10 | 종목별 기준일이 다르면 알 수 있음 | 코드: `maxDate` 계산과 카드별 비교, B2 문자열. 임시 확인(코드 수정 없이는 어려우면 DevTools로 B2 DOM 구조만 확인하고 로직은 코드 리뷰) | 3.5 표의 문자열이 코드로 생성됨. 모두 같을 때 B2·부제 3이 없음. 달라질 때 해당 카드만 `MM-DD 기준`, 부제 3 표시(코드 경로 확인, 실데이터에서 날짜가 다른지는 미확인 — 못 재현하면 "코드 확인"으로 판정) |
| R11 | 연속 거래일 아니면 표기 보정 | 코드: 판정 함수와 근거 주석(후보 A~D 중 선택 이유가 코드 주석 또는 PR 설명에 있음). B2 `MM-DD 대비`, 부제 4 | 판정 기준이 한 곳에 있고 근거가 적혀 있다. 비연속일 때 3.5 표대로 표시. 연속일 때는 `전일 대비`(B2 없음) |
| R12 | 평가액이 R1 규칙 | `portfolioList.tsx`에서 `formatWithCommas` 임포트·사용 0건, `formatUsd` 사용. 브라우저에서 평가액 확인(포트폴리오가 없으면 코드 경로로 확인). F4·F2와 대조 | 1234→`$1,234.00`, 1234.5→`$1,234.50`. `{' '}$` 뒤붙임 0건 |
| R13 | 새 포매터는 `utils.ts`에, `formatWithCommas`는 동작 불변 | `git diff -- src/lib/utils.ts`: `formatWithCommas` 줄(34~38행)에 변경 없음, 새 함수 3개만 추가 | `formatWithCommas` diff 0줄. 새 함수는 `utils.ts`에만 있음(새 파일 없음) |
| R14 (선택) | 카드가 순서대로 읽힘 | 접근성 트리에서 한 카드 읽기 순서 | `수정 종가 → 값 → 전일 대비 방향 → % → 금액` 순. 구현하지 않아도 실패 아님 |

**회귀 확인**

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | `formatWithCommas` 미변경 | `git diff -- src/lib/utils.ts` | 해당 함수 줄 변경 없음 |
| G2 | Home 밖 금액·거래량 표기 불변 | `git diff --stat`에 `capSortedTable`, `portfolioMetrics`, `portfolio/$id`, `portfolioListItem` 없음. 가능하면 변경 전후 캡처 | 변경 파일이 3절 작업 목록(utils, trendList, portfolioList) 이외에 없다. 이 화면들의 코드 diff 0 |
| G3 | 다른 `CustomTooltip` Tab 순서 불변 | 6절 사용처 목록의 파일 diff 확인. gnb·cardTicker·hotCard·portfolioMetrics에서 Tab을 눌러 이전과 같은 정지점(현 상태: 툴팁 트리거는 정지점 아님) | 위 파일 diff 0, `customTooltip.tsx` diff 0 |
| G4 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0, 위반 0건 |
| G5 | 타입 검사 | `pnpm exec tsc --noEmit` (또는 `pnpm check`) | 오류 0 |
| G6 | 인라인 스타일·무채색 하드코딩 없음 | grep `style=\{\{`, `(bg\|text\|border)-(white\|black\|gray)` in 변경 파일 | 0건 |
| G7 | 카드 폭·M-2 범위 불변 | grep `w-\[320px\]`, `scrollbar-hide`, `useHorizontalScroll` 변경 없음, 이전/다음 버튼 코드 diff 없음 | 해당 줄 diff 0. 로딩·오류 분기(`trendsLoading`, `trendsError`) diff 0 |
| G8 | 문서·토큰 | `git diff --stat -- src/styles.css` | `styles.css` 변경 없음(새 토큰 없음) |

## 11. 구현 작업 단위 (파일 단위, 겹침 없음)

| 순서 | 작업 | 수정 파일 | 의존 | 담당 범위 |
|---|---|---|---|---|
| 1 | 포매터 추가 | `src/lib/utils.ts` | 없음 | `formatUsd`, `formatSignedUsd`, `formatSignedPercent` 추가. `formatWithCommas` 줄 불변. 9절 표 대조 |
| 2-A | 시장 현황 카드 | `src/components/home/trendList.tsx` | 1 | 3·4·5·8절 전부(R1~R11, R14 부분). `CustomTooltip` 임포트 제거. 변동률·기준일·연속 판정 계산(trendList 안, `useMemo`의 `dataSource` 확장). 로딩·오류·캐러셀 코드는 건드리지 않는다 |
| 2-B | 평가액 | `src/components/home/portfolioList.tsx` | 1 | R12. `formatWithCommas` 임포트 제거, `formatUsd` 적용. 나머지 줄 불변 |
| 3 | 리뷰어 교차 검토 | (수정 없음) | 2-A, 2-B | 10절 표 |

- 2-A와 2-B는 서로 다른 파일이라 병렬 가능. 둘 다 1번에 의존.
- 문서 갱신(`research.md` 색 규칙·금액 표기 한 줄, `home.md` H-2)은 3단계(구현 인계) 작업 목록에서 정한다. 아래 12절에 바꿀 문장을 남겼다.
- `customTooltip.tsx`, `ui/tooltip.tsx`, `styles.css`는 수정하지 않는다.
- M-2와 겹치는 부분: 같은 `trendList.tsx`지만 M-2는 스크롤 컨테이너·버튼·카드 폭·로딩/오류, H-2는 카드 `li` 내부와 헤더 부제다. 같은 PR이 아니므로 먼저 머지되는 쪽 기준으로 다음 쪽이 병합해야 한다. M-2에서 스켈레톤 카드를 만들 때는 이번 카드 구조(3.2)를 따라 그린다.

## 12. 확인이 필요한 사항 (추정·가설·결정)

| # | 내용 | 종류 | 영향 |
|---|---|---|---|
| 1 | R11 판정 기준 A~D 중 무엇으로 할지 | 구현 시 결정(승인됨) | 3.5 표 |
| 2 | R11 비연속 카드를 "값 유지 + `MM-DD 대비`"로 할지 "변동 `-`"로 할지. 이 명세는 값 유지 | 디자인 판단, 사용자 확인 권장 | 3.5, 4절 8번 |
| 3 | 전일 0일 때 방향을 중립으로 처리(4절 6번). 실제 ETF 가격 0은 거의 없을 것(추정) | 디자인 판단 | 낮음 |
| 4 | 금액이 `$0.00`인데 %가 0이 아닌 경우(가격이 매우 낮을 때) 방향은 % 기준 | 디자인 판단 | 낮음 |
| 5 | 종목별 최신 날짜가 실제로 다른지(F1) | 데이터 미확인 | R10 재현 여부 |
| 6 | `green-700` hover 대비 4.56(여유 0.06). 문제 되면 `green-800` | 사용자 결정 몫 | 7절 |
| 7 | 날짜 값 타입(`Date`/문자열)과 UTC 기준 | 추정 | 3.5 R11 구현 |
| 8 | Pretendard `tabular-nums` 지원 | 가설 | 숫자 정렬만 영향 |
| 9 | lucide `aria-hidden` 기본값 | 가설 | 명시 지정으로 회피 |
| 10 | 스크린리더가 `-`(대시), `+1.21%`를 어떻게 읽는지 | 가설, 미확인 | 4절 SR 문장은 의도한 읽기 |
| 11 | Home 다크 모드 적용 여부 | 추정 | 7절 |
| 12 | 로그인한 상태·실데이터에서 카드가 실제로 어떻게 보이는지 | 브라우저 미확인 | 10절 R5·R6 |
| 13 | DEFAULT_TICKERS 개수 | 미확인 | R11 후보 D의 안정성 |

**`home.md` H-2 갱신 시 바꿀 문장** (이번에는 수정하지 않음)

| home.md 위치 | 현재 문장 | 바꿀 내용 |
|---|---|---|
| H-2 문제 1 (35행) | `통화 표기 불일치: …` | `(반영됨)`을 붙이고 규칙을 `$701.61 / +$7.82 / -$0.01 / $0.00`으로 확정 기록 |
| 44행 | `… formatUsd, formatSignedPercent 추가를 제안` | `formatUsd`, `formatSignedUsd`, `formatSignedPercent`를 `utils.ts`에 추가(반영됨). `formatWithCommas` 불변 |
| 45행 | `1줄 ▲ +1.12%… 하락은 ▼ -0.01%, 보합은 – 0.00%` | 아이콘은 lucide `ArrowUp`/`ArrowDown`/`Minus`, `size-4`, `aria-hidden`. 방향은 표시된 % 문자열 기준. 보합 `0.00%`는 반올림 0 포함 |
| 46행 | `YYYY-MM-DD 종가 · 전일 대비 (미국 시장 마감 기준)` | `YYYY-MM-DD 수정 종가 · 전일 대비` + 2행 `배당·분할을 반영해 조정한 가격 · 미국 시장 마감 기준` |
| 47행 | `하락은 현 토큰 text-destructive 유지하되…제안` | 상승 `text-green-700`(5.02:1/4.56:1 계산값), 하락 `text-red-700`(6.47:1/5.88:1), 보합 `text-muted-foreground`. 새 토큰 없음. 결정 b3 |
| 49행 | `툴팁은 cursor-help만 있어…` | 툴팁 제거, 이름은 줄바꿈으로 전체 노출, 가격 설명은 부제 2. `CustomTooltip` 불변 |
| 추가 | — | R10 `MM-DD 기준`, R11 `MM-DD 대비`, 헤더 부제 3·4 추가 |
| 160행 F 줄 | `formatUsd, formatSignedPercent` | `formatSignedUsd` 추가 |

## 13. 추가 제안 (범위 밖, 짧게)

- 다른 화면의 `text-green-600`/`text-red-600`/`text-destructive` 방향 표기도 같은 대비 문제가 있다(`src/` grep 기준 `text-green`/`text-red` 사용 19줄). 별도 항목으로 정리.
- `portfolioList`·`portfolioPresets`·`portfolioMetrics`의 툴팁은 키보드로 열 수 없다. 필요하면 `CustomTooltip`에 기본값 false인 opt-in prop을 추가하는 안을 그때 검토.
- 다른 화면 금액 표기(`portfolio/$id`의 `{값}$`, `portfolioMetrics`의 정수 `$`)는 [승인 1] 결정대로 별도 항목.
- `portfolioList` 평가액에 라벨(`최종 평가액`)과 수익률은 M-3 몫.
