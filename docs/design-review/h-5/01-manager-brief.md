# 01. 매니저 브리프 — H-5 위험도 배지 5단계 + M-1 추천 포트폴리오 티커·비중·버튼·로딩

- 작성: manager / 2026-10-20
- 진행 방식: H-3과 같다. 기획 단계를 생략하고 designer에게 바로 맡긴다. 근거는 `docs/design/home.md` H-5·M-1과 4절 확인 사항 9번이다. 사용자가 요청한 전체 순서는 H-5+M-1 → H-4 → M-2다.
- 두 항목을 묶은 이유: 둘 다 `src/components/home/portfolioPresets.tsx` 한 파일을 고친다.
- designer agent ID: `a9081f65d9d7364f4` (1차 위임, 2026-10-20). 이 작업 안의 재요청은 같은 ID로 보낸다.

## 목표

추천 포트폴리오 목록에서 사용자가 위험도 5단계를 서로 구분하고, 각 포트폴리오의 구성 종목과 비중을 한눈에 보고, 원하는 포트폴리오의 백테스트로 바로 들어갈 수 있게 한다.

## 범위

- 포함
  - 위험도 표현: 5단계 구분, 의미색 `destructive` 사용 여부
  - 티커 표기: `[ VTI ]` 대신 칩, 비중 표시
  - 티커 툴팁 처리
  - 버튼 `aria-label`
  - 행 클릭 영역
  - 로딩 표시
  - 설명 글자 크기
  - 375px 줄바꿈
- 제외
  - 카드 모서리 `rounded-xl` → `rounded-lg`. M-3 범위이고 `index.tsx`·`portfolioList`도 함께 고쳐야 하기 때문이다.
  - `ui/badge.tsx` 변경. Home 밖 `portfolio/$id`, `capSortedTable`, `marketTrendTable`과 Home의 `titleComponent`에서도 쓴다.
  - `CustomTooltip` 변경. H-2 결정과 같다.
  - 프리셋 데이터 변경, H-4, M-2

## 확정 규칙 (바꾸지 않음)

- `docs/research.md` 「스타일 시스템」과 `docs/decisions.md`
  - 미국식 의미색: 상승 `green-700`, 하락 `red-700`
  - 새 토큰을 만들지 않는다
  - 무채색 하드코딩과 `style={{}}`를 쓰지 않는다
  - 숫자 표기는 `src/lib/utils.ts`의 포매터를 쓴다(`formatUsd`, `formatSignedUsd`, `formatSignedPercent`)
- `CustomTooltip`은 바꾸지 않는다.

## 코드로 확인한 현재 상태와 home.md와 다른 점

매니저가 2026-10-20에 코드를 읽어 확인했다. 브라우저 확인은 하지 않았다.

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | 위험도 variant | 5단계를 3 variant로 접는다 | 같다(`portfolioPresets.tsx` 41~51행). `VERY_LOW`/`LOW`는 `secondary`, `MEDIUM`은 `outline`, 나머지는 `destructive`(`bg-destructive/10 text-destructive`) | 일치 |
| 2 | 위험도 분포 | (언급 없음) | 프리셋 6개가 5단계를 모두 쓴다. VERY_HIGH 1(100% 주식형), HIGH 1(성장 중심형), MEDIUM 2(3펀드, 게으른), LOW 1(채권 중심형), VERY_LOW 1(은퇴자 안전형) | 보강 |
| 3 | 위험도 대비 | (언급 없음) | `destructive` 배지 글자는 `text-destructive`(#e23b4a)이고, `bg-destructive/10` 배경 위에서 4.5:1에 못 미칠 가능성이 높다(*추정*. 흰 배경에서도 4.24:1, H-2 계산값) | **차이 A** |
| 4 | 라벨 함수 | (언급 없음) | `riskTypeToKorean`은 이 파일에서만 쓴다. `riskTypeOptions`는 정의만 있고 사용처가 0곳이다(grep) | 보강 |
| 5 | 티커 표기 | `[ VTI ]` | 같다(89행). 비중 데이터(`asset.weight`)는 있지만 표시하지 않는다. 6개 프리셋 모두 비중 합이 1.0이다 | 일치 |
| 6 | 티커 툴팁 내용 | "툴팁은 마우스 호버 전제(*추정*)" | 툴팁에는 티커, `longName`, **보유 종목(holdings) 목록, 섹터 목록**이 들어 있다(60~87행). home.md는 이 내용 규모를 적지 않았다. 트리거가 `tabIndex` 없는 `span`이라 키보드로는 열 수 없다(H-2에서 코드 확인) | **차이 B** |
| 7 | 로딩 | 스피너 크기 미지정, 0×0일 수 있음(*추정*) | 같다. 그런데 **티커와 비중은 정적 데이터(`PORTFOLIO_PRESETS`)라 로딩과 관계없이 바로 그릴 수 있다.** `etfInfos`가 필요한 곳은 툴팁 내용뿐인데도, 지금은 로딩 중에 티커 자리 전체를 스피너로 바꾼다. 스켈레톤이 아예 필요 없을 수도 있다 | **차이 C (중요)** |
| 8 | 버튼 이름 | 모든 행이 "포트폴리오 분석 시작" | 같다(101행). 이동 경로는 `/backtesting?presetId={id}`다 | 일치 |
| 9 | 행 클릭 | 화살표 버튼만 클릭된다 | 같다. `li`에 `p-2`, 버튼은 `w-10 h-10`(40px) | 일치 |
| 10 | 설명 글자 | `text-xs` | 같다(53행) | 일치 |
| 11 | key | (언급 없음) | `li key={preset.name}`. `preset.id`가 있다 | 작은 메모 |
| 12 | 비중 표기 규칙 | `VTI 60%` 형식 제안 | utils에는 부호 없는 퍼센트 포매터가 없다. `formatSignedPercent`는 `+60.00%`처럼 부호와 소수 2자리를 붙여 비중 표기에 맞지 않는다 | **결정 지점** |

## 위임 기록

- 1차 위임: designer (agent ID는 호출 후 03에 적는다)
- 위임 메시지 원문은 아래와 같다.

```
목표: Home「추천 포트폴리오」목록(src/components/home/portfolioPresets.tsx)에서 위험도 5단계를 구분할 수 있게 하고(H-5), 티커 표기·비중·버튼 이름·로딩 표시를 정리하는(M-1) 디자인 명세를 작성한다. 구현자가 추가 질문 없이 작업하고, 리뷰어(gpt-reviewer, 코드 수정 없이 교차 검토)가 항목별로 통과/실패를 판정할 수 있어야 한다. 기획 단계는 없다. docs/design/home.md H-5·M-1과 4절 확인 사항 9가 요구사항의 근거다.

(전체 원문은 Agent 호출 프롬프트와 같다. 03-manager-review.md에 요지를 남긴다.)
```
