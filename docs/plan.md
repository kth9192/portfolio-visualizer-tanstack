# 현재 작업 계획

> 기술 제약은 `research.md`, 재발 방지 기록은 `rules.md`, 제품 방향은 `product.md`, 완료 경위는 `done.md`.
>
> **불변 제약** — 새 컴포넌트는 `research.md` 「스타일 시스템」을 따른다. `vite.config.ts`에 `nitro` 플러그인을 넣지 않는다.

## 읽기와 갱신

- **에이전트의 제안·문서 기록은 사용자 합의의 증거가 아니다.** 여기 적혀 있다는 이유로 승인된 범위로 취급하지 않는다. 승인 근거가 불명확하면 실행 전에 확인한다.
- **승인은 제시한 범위까지만 적용한다.** 「진행해」를 관련 항목 전체의 재설계 허가로 넓히지 않는다. 대기 항목은 착수 신호가 아니다.
- 사용자가 합의를 정정하면 그 설명을 우선한다. 과거 계획으로 반박하지 않는다.
- 진행 상태·확인된 사실 오류는 갱신한다. **범위·우선순위·착수 조건의 변경은 사용자 동의 후** 반영한다.
- 끝난 항목은 즉시 지운다. 재현 불가능한 관측·기각 근거만 `done.md`로 옮긴다.

## 열린 작업

lib 리팩터링이 확장 기능의 선행 조건이다 — 확장 기능이 전부 이 계산 위에 선다.

| 순위 | 항목 | 상태·착수 조건 |
|---|---|---|
| 1 | 계산 버그 | 미착수. 단위 테스트와 같이 한다 |
| 2 | 시뮬레이션 단일화 | 1 다음. `lib/finance/` 신설과 함께 |
| 3 | 서비스 에러 구분 | 미착수 |
| 4 | 이름·위치 정리 | 영향 범위가 넓어 한 번에 일괄 처리 |
| 5 | 벤치마크 데이터 확인 | 미착수. 2026-10-20 H-3 승인 9번으로 등록. 순위는 등록 순서일 뿐 사용자가 정하지 않았다 |
| 6 | 게스트 판정·만료 정리 | 미착수. 2026-10-20 H-4 승인 9번으로 등록. 순위는 등록 순서일 뿐 사용자가 정하지 않았다 |

## 게스트 판정·만료 정리

- **판정 출처 전환**: `src/components/home/titleComponent.tsx`가 `isGuest = !name || name.includes('guest')`로 이름 문자열을 보고 게스트를 판정한다. 세션에는 `isGuest`·`guestExpiresAt` 필드가 따로 있다(`src/lib/auth.ts` additionalFields). 이를 `session.user.isGuest`로 바꾸면 두 문제가 사라진다. 하나는 세션 로딩 중 게스트 UI가 깜빡이는 것(*추정*)이고, 다른 하나는 이름에 'guest'가 들어간 일반 사용자를 게스트로 잘못 보는 것이다. 이 변경은 로직 변경이다(`docs/design-review/h-4/02-designer.md` (g) g2).
- **24시간 자동 삭제가 실제로 동작하지 않는다**: 정리 함수 `clearGuestAccount`와 만료 조회 `getGuestAccountInfo`는 **저장소 안에서 호출하는 곳이 없다**(2026-10-20 메인 세션·매니저가 grep으로 확인. `research.md` 47행에도 기록). 저장소 **밖의** DB 예약 작업이나 외부 스케줄러 같은 장치가 있는지는 **확인하지 못했다**. H-4에서 Home·로그인 화면 문구를 사실에 맞게 바꿨다. 삭제를 실제로 구현할지, 아니면 관련 코드(`guestExpiresAt`·`clearGuestAccount`)를 정리할지는 제품 결정이며 사용자 동의 후 진행한다.

## 벤치마크 데이터 확인

- Home 「벤치마크 비교」에서 VTI·QQQ 선이 25-01 무렵부터 시작한다. `benchmark_data`의 24년 데이터 누락인지 의도인지 확인한다(`docs/design/home.md` 확인 사항 5).
- 벤치마크는 `benchmark_data.close`, 프리셋은 `adj_close`로 계산한다. `close`가 수정 종가(배당 반영)인지 확인한다(`docs/design-review/h-3/02-designer.md` N10).
- 결과에 따라 기준 시점 정렬(차이 E)과 부제 문구("수정 종가 기준")를 정한다. 계산 변경은 사용자 동의 후 진행한다.

## 계산 버그

- `calculateCumulativeReturn` — `return`이 for 루프 **안**에 있어 항상 원소 1개를 반환한다(`backtestCalculator.ts` 389~401행 부근).
- **변동성 연환산이 `√252`다** — `portfolioMetrics.tsx`가 **월간** 시뮬레이션 값으로 수익률을 만들고 일간 계수를 곱한다. 월간이면 `√12`. Sharpe가 이 값을 분모로 쓰므로 같이 틀어진다. *(2026-10-19 코드 읽기로 확인. 실제 수치 비교는 안 했다)*
- **CAGR 기간이 정수 연도다** — `differenceInYears`가 내림이라 2년 11개월이 2년이 된다. 1년 미만이면 CAGR 0. *(코드 읽기로 확인)*
- 같은 파일의 변동성 입력이 「월 수익률」이 아니라 `1 + cumulativeReturn`의 변화율이다 — 수학적으로는 월 수익률과 같지만 이름(`dailyReturns`)이 틀렸다.
- 순수 함수 단위 테스트 도입 — 현재 테스트 0개.

## 시뮬레이션 단일화

- 월간 시뮬레이션이 `usePortfolioSimulationMonthly.ts`와 `backtestCalculator.ts`에 **이중 구현**이다.
- `getPerETFMonthlyReturns`가 `backtestCalculator.ts`(export만 하고 호출처 0)와 `riskBubbleCard.tsx`(로컬 함수)에 따로 있다.
- `rebalancePortfolio` ↔ `rebalancePortfolioForChart` 사실상 동일. `DEFAULT_TICKERS`가 `resource.ts` ↔ `etfService.server.ts`에 중복.
- `backtestCalculator.ts`가 520줄(구성·리밸런싱·수익률·지표·날짜 혼재) → `lib/finance/`로 도메인 분리.

## 서비스 에러 구분

`etfService.server.ts`·`portfolioService.server.ts` 등이 `catch → []/null`이라 실제 장애가 빈 화면으로 위장된다. Result 또는 throw로 구분한다. 배당 NULL 처리와 직결.

## 이름·위치 정리

- 오타: `matToDTO`(→map), `calculatMaximumDrawdown`, `interface/enum/rebanalceFrequency`(→rebalance).
- 훅 명명: HTTP 동사(`useGet*`/`usePost*`)와 도메인 동사 혼용 → 조회 `use<Domain>`, 변이 `use<Verb><Domain>`으로. mutation이 `hooks/query/`에 섞임(`usePostGuestLogin`). 약어 `Etf` ↔ `ETF` 통일.
- 서버 함수 위치: 루트 `server/guestAuthFn.ts`·`sessionFn.ts`를 `server/functions/`로. 게스트 관련 이름을 `guestAuth*`로 정렬.
- Query key 평면 상수 → 팩토리(`{ all, detail(id) }`).
- 결정 지점: 훅 폴더를 query/mutation으로 끝까지 분리할지, 평면화할지 — 착수 시 묻는다.

## 📦 보류 (착수 미정)

방향은 `product.md` 「확장 방향」. 아래는 기존 설계에서 남길 의존 관계와 결정만이다.

- **1차 (기존 데이터 재활용, 서로 독립)**: 드로다운 차트 · 연/월 수익률 히트맵(`heatMapChart` 래퍼) · 섹터 비중(pieChart).
- **ETF 상세 `/etf/$symbol`**: 섹터 차트 재활용. 단건 조회 `getETFDetail(symbol)`을 새로 만든다 — `getETFList`는 매 호출 전체 테이블을 적재하므로 재사용하지 않는다.
- **2차**: 롤링 수익률/변동성 · 배당 분석(NULL은 「데이터 없음」 처리) · Sortino/Calmar.
- **3차**: 상관관계 매트릭스(자산 10개 이상이면 O(N²) → 서버 계산 검토) → Beta/Alpha(`benchmark_data.monthly_return`, 기간 정렬 필요).
- UI: 포트폴리오 상세가 차트로 과밀해지므로 탭/아코디언 분리. ApexCharts 다중 인스턴스는 `lazy` + `Suspense`.
- 새 DB 테이블은 필요 없다.
