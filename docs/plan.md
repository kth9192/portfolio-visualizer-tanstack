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
| 1 | 계산 버그 | 해결(2026-10-22, 아래 절). 시작일 시간대 문제(11번)도 해결 |
| 2 | 시뮬레이션 단일화 | 해결(2026-10-22, 아래 절) |
| 3 | 서비스 에러 구분 | 해결(2026-10-21, 아래 절). 배당 NULL 처리는 배당 분석 기능에서 다룬다 |
| 4 | 이름·위치 정리 | 해결(2026-10-22, 아래 절) |
| 5 | 벤치마크 데이터 확인 | 해결(2026-10-22). 배치 수정·재적재·검증 완료(아래). Home 부제에 수정 종가 기준도 표기했다(2026-10-23) |
| 6 | 게스트 판정·만료 정리 | 판정은 해결(2026-10-22). 만료 삭제는 앱 밖 예약 작업으로 동작하는 것으로 보인다(*추정*, 아래). 작업 내용 확인과 문구·세션 기간 정리가 남았다 |
| 7 | 저장 지표 0 고정·표시 단위 오류 | 해결(2026-10-22, 아래 절) |
| 8 | 저장 날짜 하루 앞당겨짐 | 해결(2026-10-21, `decisions.md` 같은 날 항목). 기존 행은 사용자 지시로 모두 지워 보정할 것이 없다. Home 기간 줄도 복원했다(2026-10-21) |
| 11 | 백테스트 조회 시작일이 시간대에 따라 한 달 앞당겨짐 | 해결(2026-10-22). `useBacktesting`·`useBacktestingMonthly`·`useBenchmarks`가 시작·종료일을 같은 달력 날짜의 UTC 자정(`toUtcCalendarDate`)으로 보낸다. 서버는 년월을 UTC로 만든다(`utcYearMonth`). 월별 조회는 `date` 대신 `year_month`로 걸러, 고른 시작 달과 끝 달을 모두 포함한다(이전에는 끝 달이 빠지고 전월이 들어왔다). 응답의 `year_month`는 DB 값을 그대로 쓴다. 확인: 2025-10~2026-10이 12개월("1년")로 계산되고 CAGR = 누적 수익률이다. Home 벤치마크는 그대로 2023-10~2026-10이다. 테스트 U1~U4 |
| 10 | 포트폴리오 단건 조회·삭제에 소유자 검사 없음 | 해결(2026-10-22). `getPortfolioById`·`deletePortfolio`가 세션 사용자로 거른다(`findFirst`/`deleteMany`의 `where`에 `user_id`). 다른 사용자의 포트폴리오는 존재를 드러내지 않도록 `null`(없음)로 응답하고, 로그인하지 않은 요청은 `Unauthorized` 오류다. 확인: 다른 게스트로 남의 포트폴리오를 조회·삭제하면 둘 다 `null`이 나오고, 상세 화면은 불러오기 실패 상태이며, DB 행은 남아 있다. 본인 포트폴리오는 저장 → 조회 → 삭제가 정상 동작한다 |
| 9 | 수정 화면에서 저장된 기간이 오늘로 덮어써짐 | 해결(2026-10-21). `backtesting/index.tsx`에서 `portfolioData`가 바뀔 때마다 `setting`을 오늘·월간으로 다시 넣던 effect를 지웠다. 이 effect는 프리셋의 리밸런싱 주기(분기별 등)도 월간으로 덮고 있었다. 확인: 수정 화면 시작일 2026-04 유지, 3펀드 프리셋은 분기별, 새로 만들기는 오늘·월간. 수정 → 새로 만들기 폼 잔류도 확인했다(2026-10-21): `/backtesting`으로 가는 링크가 모두 다른 화면(Home, `/portfolio`)에 있어 라우트가 다시 마운트되고, 이름은 빈칸·기간은 오늘로 나온다 |

## 저장 지표 0 고정·표시 단위 오류

- **P1 저장 시 지표 0 고정**: `src/routes/_authenticated/backtesting/index.tsx` 195~202행의 `handleSave`는 `metrics`를 `{ totalReturn: lastItem.cumulativeReturnsPercent, cagr: 0, mdd: 0, volatility: 0, sharpRatio: 0, finalAmount: lastItem.portfolioValue }`로 저장한다(2026-10-21 매니저 확인). 그래서 DB에는 누적 수익률(퍼센트)과 최종 금액만 실제 값으로 남는다.
  - 상세 페이지 `portfolio/$id.tsx`에는 모든 포트폴리오의 연평균 수익률·MDD·샤프가 0으로 보인다(designer 코드 확인, `docs/design-review/m-3/02-designer.md` 12.3).
  - 그 전까지 상세 페이지의 해당 카드를 숨기는 임시 조치도 검토할 수 있다.
- **P2 상세 페이지 단위 오류**: `portfolio/$id.tsx`가 `cagr`·`mdd`를 `* 100` 없이 출력한다. 백테스트 화면(`portfolioMetrics.tsx`)은 `* 100`을 곱해 보여 주므로, P1을 고쳐 실제 비율이 저장되는 순간 상세 페이지 값이 100배 틀린다. **P1과 함께 고친다.**
  - 단위 정리: `totalReturn`은 퍼센트, `cagr`·`mdd`는 비율(`portfolioMetrics.tsx` 194~236행).
- **이미 저장된 포트폴리오**: 고친 뒤에도 DB에는 0이 남는다. 다시 저장하거나 서버에서 다시 계산하지 않으면 바뀌지 않는다(*추정*). 기존 저장분을 어떻게 처리할지(재계산, 표시 숨김, 그대로 둠)는 사용자 결정이다.
- **P3 AI 에이전트의 총 수익률**: `src/lib/ai/portfolioAgent.ts` 155행 부근이 `finalAmount * 100`을 "총 수익률"로 쓴다(designer 코드 확인, 매니저는 다시 확인하지 않음). P1·P2와 원인은 다르지만 같은 지표를 잘못 읽는 문제라 여기 함께 적는다.
- **「계산 버그」(1)와의 관계**: P1을 고치면 `cagr`·`volatility`·`sharpRatio`의 실제 계산값이 저장된다. 그런데 이 값들은 「계산 버그」의 CAGR 정수 연도 문제와 변동성 `√252` 문제를 그대로 담고 있다. 1을 먼저 고치거나 같은 작업에서 고치지 않으면 0 대신 틀린 값이 저장된다. 그래서 1과 같은 작업으로 묶거나 1 다음에 하는 것이 자연스럽다. 결정은 사용자가 한다.
- Home 「내 포트폴리오」는 M-3에서 `totalReturn`·`finalAmount`만 쓰도록 했으므로 이 결함의 영향을 받지 않는다.
- 해결(2026-10-22, 사용자 지시)
  - P1: 저장할 때 화면과 같은 `calculateMonthlyPortfolioMetrics`(1번에서 만듦)로 같은 시뮬레이션 데이터를 계산해 cagr·mdd·volatility·sharpRatio를 저장한다. 단위는 totalReturn이 퍼센트, cagr·mdd·volatility가 비율, sharpRatio가 배수다.
  - P2: 상세 페이지는 `savedMetricsDisplay`(`components/portfolio/portfolioDetailModel.ts`, 테스트 D1~D4)로 cagr·mdd를 ×100 퍼센트로, 샤프를 소수 둘째 자리로 표시하고, CAGR에 상승·하락 색을 쓴다. 네 값이 모두 0인 이전 저장분은 "-"와 "다시 저장하면 계산됩니다"로 표시한다.
  - P3: AI 분석 프롬프트의 총 수익률을 `totalReturn`(퍼센트)으로 바꾸고, MDD·변동성에 %를 붙이고, 샤프에서 ×100을 뺐다. 이 패널(`aiAnalyzePanel`)은 지금 어느 화면에서도 쓰이지 않는다.
  - 기존 저장분: 남은 행은 접근할 수 없는 확인용 1건뿐이라 다시 계산하지 않았다.
  - 확인: 3펀드 2025-10~2026-10을 백테스트하고 저장한 뒤 상세를 열었다.
    - 백테스트 화면과 상세가 같다(CAGR +13.16%, 샤프 1.11, MDD -5.61%).
    - DB에는 total_return 13.1632, cagr 0.1316, mdd -0.0561, volatility 0.1185, sharp_ratio 1.111로 저장됐다.
    - 확인용 행은 삭제했다.

## 저장 날짜 하루 앞당겨짐

- 증상: 백테스트 화면에서 시작 2021-01, 종료 2024-12로 저장하자 Home 목록에 기간이 `2020.12 ~ 2024.11`로 나왔다(2026-10-21 메인 세션 브라우저 확인, 게스트·KST 브라우저).
- 원인(코드 확인 + *추정*): `portfolio_settings.start_date`·`end_date`가 `DateTime @db.Date`(날짜만, `prisma/schema.prisma` 238·239행)인데, 저장 경로(`portfolioService.server.ts` `savePortfolio`)는 클라이언트가 보낸 `Date`를 그대로 넣는다. 클라이언트의 KST 자정(2021-01-01 00:00 +09:00)은 UTC로 2020-12-31 15:00이라, 날짜만 남기면 2020-12-31이 된다(*추정*: 직렬화·잘림 시점은 확인하지 않음).
- 영향: 저장된 포트폴리오의 날짜가 KST 사용자 기준 하루 앞선다. 날짜 선택기로 연·월을 고르면 로컬 월초 자정이 만들어지므로(`dateSelect.tsx` 12~18행), 고른 날짜는 월 단위로 한 달 앞서 보인다(예: 2021-01-01 → 2020-12-31). 날짜를 바꾸지 않은 초기값(현재 시각)은 시각에 따라 밀리지 않을 수 있다(*추정*). 상세 페이지(`portfolio/$id.tsx` 134~175행)도 같은 저장값을 차트 기간과 다시 백테스트할 때의 시작일로 쓰므로 함께 영향받는다(*추정*).
- 화면 조치: M-3에서 Home 「내 포트폴리오」의 기간 줄은 이 결함이 고쳐질 때까지 빼 두었다(`decisions.md` 2026-10-21 「M-3 기간 줄 제외」). 고친 뒤 기간 줄을 다시 넣는다(명세 `docs/design-review/m-3/02-designer.md` 5.2 P표).
- 원인 확인(2026-10-21): 브라우저가 보낸 시작일이 `2026-03-31T15:00:00.000Z`(KST 2026-04-01 자정)였다.
- 해결(2026-10-21): `src/lib/calendarDate.ts`를 추가했다. 저장 훅(`useSavePortfolio`)은 로컬 달력 날짜를 같은 날짜의 UTC 자정으로 바꿔 보내고, 단건 조회 훅(`useGetPortfolio`)은 UTC 자정을 같은 날짜의 로컬 자정으로 바꿔 받는다. 서버와 스키마는 바꾸지 않았다.
  - 검증: 시작 2026-04로 저장하자 DB `start_date`가 `2026-04-01`, `end_date`가 `2026-10-21`로 남았고, 상세 페이지도 2026-04-01 ~ 2026-10-21로 표시했다. 변환 함수는 단위 테스트가 있고, LA·서울·UTC+14 시간대에서도 같은 달력 날짜가 나오는 것을 확인했다.
- 남은 것
  - 기존 행 정리(2026-10-21): DB에 있던 포트폴리오 7건(이 세션 전 1건, 검증용 6건)을 사용자 지시로 모두 지웠다(종목·설정·지표는 cascade). 이전 1건은 시작일만 밀려 있었고(선택기로 고른 월초), 종료일은 저장 시각이 KST 오후라 밀리지 않았다. 그래서 일괄 +1일은 맞지 않는다.
  - 정리 후 재검증: 3펀드 프리셋에서 시작 2024-10, 종료 2025-10을 선택기로 골라 저장했다. DB에는 `2024-10-01`·`2025-10-01`·`quarterly`로 들어갔고, 수정 화면과 상세 페이지도 같은 값을 보였다.
  - DB는 `.env.local`의 원격 Supabase(서울 리전)다. 로컬 DB가 아니다.
  - 목록 조회 변환(2026-10-21): `useGetPortfolios`의 `fetchPortfolios`가 `withLocalSettingDates`로 바꾸고, 같은 queryKey를 채우는 `/portfolio` loader도 이 함수를 쓴다. 단건 조회도 같은 함수를 쓴다.
    - SSR 시간대 확인(2026-10-22): 서버의 QueryClient 캐시는 브라우저로 넘어가지 않는다(`queryProvider`가 서버에서 매번 새로 만들고 dehydrate하지 않음). 그래서 화면의 날짜는 항상 브라우저에서 변환한 값이다. 다만 상세 loader가 포트폴리오 전체를 반환해, 서버 시간대로 변환한 날짜가 HTML에 실리고 있었다. 탭 제목에 필요한 이름만 반환하도록 바꿨다. 확인: SSR HTML에 `startDate` 없음, 상세 화면 기간 2024-10-01 ~ 2025-10-01.
  - Home 「내 포트폴리오」 기간 줄 복원(2026-10-21): M-3 명세 5.2 P표대로 `formatPortfolioPeriod`(P1~P5 테스트)와 누적 수익률 아래 `기간 yyyy.MM ~ yyyy.MM` 줄을 다시 넣었다. 800px·375px에서 `기간 2024.10 ~ 2025.10`으로 보이고 가로 넘침이 없다.

## 게스트 판정·만료 정리

- **판정 출처 전환**: `src/components/home/titleComponent.tsx`가 `isGuest = !name || name.includes('guest')`로 이름 문자열을 보고 게스트를 판정한다. 세션에는 `isGuest`·`guestExpiresAt` 필드가 따로 있다(`src/lib/auth.ts` additionalFields). 이를 `session.user.isGuest`로 바꾸면 두 문제가 사라진다. 하나는 세션 로딩 중 게스트 UI가 깜빡이는 것(*추정*)이고, 다른 하나는 이름에 'guest'가 들어간 일반 사용자를 게스트로 잘못 보는 것이다. 이 변경은 로직 변경이다(`docs/design-review/h-4/02-designer.md` (g) g2).
  - 해결(2026-10-22): `titleModel.ts`의 `titleDisplay`가 `session.user.isGuest === true`로 판정한다. 클라이언트 세션 타입에 additionalFields를 반영했다(`auth-client.ts`의 `inferAdditionalFields`).
  - 세션을 불러오는 동안에는 인사말만 보이고 게스트 표시는 하지 않는다. 그래서 일반 사용자에게 게스트 UI가 깜빡이지 않는 대신, 게스트에게는 안내 상자가 로드 후에 나타난다.
  - 확인
    - 단위 테스트 T1~T6(이름에 guest가 들어간 일반 사용자 포함)
    - 브라우저(게스트): 세션 `isGuest: true`, 배지와 안내가 보임. 로딩 중에는 안내 없음
    - 일반 사용자 로그인은 브라우저에서 확인하지 못했다(로그인 수단 없음)
- **24시간 자동 삭제는 앱 코드가 아니라 앱 밖에서 동작하는 것으로 보인다**(2026-10-22 정정. 이전 기록은 "동작하지 않는다"였다): 정리 함수 `clearGuestAccount`와 만료 조회 `getGuestAccountInfo`는 **저장소 안에서 호출하는 곳이 없다**(2026-10-20 메인 세션·매니저가 grep으로 확인. `research.md` 47행에도 기록). 저장소 **밖의** DB 예약 작업이나 외부 스케줄러 같은 장치가 있는지는 **확인하지 못했다**.
  - 추가 조사(2026-10-22, 읽기 전용): 원격 DB에 `pg_cron` 확장이 설치돼 있다. 다만 앱 DB 계정으로는 `cron.job`을 읽을 권한이 없다.
    - 남은 게스트는 3개(10-21 생성 2개, 10-22 1개)뿐이고, 그 전에 확인용으로 만든 게스트는 사라졌다. 앱 밖 예약 작업이 지우는 것으로 보인다(*추정*).
    - 다만 05:44(UTC)에 만료된 게스트가 07:18에도 남아 있었다. 작업이 있다면 하루 단위 같은 간격일 것이다.
    - 재계산(2026-10-22 07:30 UTC). DB 시간대는 UTC이고, 날짜 열은 `timestamp without time zone`(UTC 값)이다.
      - 남은 게스트 3개 중 2개는 생성 후 24시간이 지나지 않았다(23.5시간, 0.8시간).
      - 24시간이 지났는데 남은 것은 1개(25.8시간, 만료 후 약 1시간 46분)뿐이다.
      - 24시간이 넘은 이전 게스트는 모두 사라졌다.
      - 그래서 만료 삭제는 일정 간격(몇 시간 또는 하루)으로 실제로 도는 것으로 본다(*추정*). 몇 시간 뒤 다시 조회해 이 1개와 곧 만료되는 1개가 사라지는지 보면 간격을 확인할 수 있다.
    - public 스키마 함수 중 guest를 다루는 것은 없다.
    - 사용자가 Supabase 대시보드(Cron Jobs)에서 확인하기로 했다. 결과에 따라 문구 복원, 앱 구현, 코드 삭제 중 하나를 정한다.
    - 게스트 세션은 7일, 계정은 24시간이라는 불일치도 함께 정한다. H-4에서 Home·로그인 화면 문구를 사실에 맞게 바꿨다. 삭제를 실제로 구현할지, 아니면 관련 코드(`guestExpiresAt`·`clearGuestAccount`)를 정리할지는 제품 결정이며 사용자 동의 후 진행한다.

## 벤치마크 데이터 확인

- Home 「벤치마크 비교」에서 VTI·QQQ 선이 25-01 무렵부터 시작한다. `benchmark_data`의 24년 데이터 누락인지 의도인지 확인한다(`docs/design/home.md` 확인 사항 5).
- 벤치마크는 `benchmark_data.close`, 프리셋은 `adj_close`로 계산한다. `close`가 수정 종가(배당 반영)인지 확인한다(`docs/design-review/h-3/02-designer.md` N10).
- 결과에 따라 기준 시점 정렬(차이 E)과 부제 문구("수정 종가 기준")를 정한다. 계산 변경은 사용자 동의 후 진행한다.
- 조사(2026-10-22). 원격 DB를 읽기 전용으로 조회했고, 데이터는 배치 저장소 `C:webprojectsportfolio-visualizer-batch`(Yahoo Finance, GitHub Actions가 매일 00:00 UTC 실행)가 넣는다.
  - 가격(종가)은 충분하다. VTI 2001-06·QQQ 1999-03부터 일별이 빠짐없이 있다.
  - 결함 1: 수정 종가가 2025-06-11 전체 적재 뒤로 갱신되지 않는다.
    - 증분 수집이 `auto_adjust` 기본값(True)으로 받아 `Adj Close`가 없고, `adj_close = close`로 저장됐다.
    - 과거 행은 다시 받지 않아, 새 배당이 생겨도 과거 수정 종가가 바뀌지 않는다.
  - 결함 2: 배당 기록이 빠진다. 하루치만 받아서, 야후가 늦게 올린 배당을 놓친다(*추정*). VTI 2025-09·12, 2026-03·06이 빠졌다.
  - 결함 3: `etf_prices_monthly`의 키가 `(symbol, date)`다.
    - 진행 중인 달은 마지막 거래일이 매일 바뀌어 날마다 새 행이 생긴다(2025-08부터 한 달에 15~22행).
    - 지난달을 다시 계산하지 않아 2025-06(06-10)·2025-07(07-01)이 월말이 아닌 값으로 굳었다.
  - 결함 4: `benchmark_data`가 처음에 12개월만 만들고(2026-02-25 실행, 2025-02부터), 이후 "마지막 월 + 1"부터 이어 붙인다.
    - 그래서 2026-03 이후 각 달이 그달 2~4일 값으로 굳었다. 예: 2026-08 = 373.84, 실제 월말 378.15.
  - 결함 5: Supabase 기본 1000행 제한 때문에, 범위·일별 조회가 전체를 읽지 못한다.
- 배치 코드 수정(2026-10-22, 사용자 지시, 배치 저장소, 미커밋·미실행. 문법 검사만 통과했고 의존성이 없어 실행은 못 했다)
  - 가격
    - 증분 수집도 `auto_adjust=False`로 받는다.
    - 마지막 저장일 14일 전부터 다시 받는다.
    - 새 배당이 보이면 그 심볼의 전체 이력을 다시 받는다.
    - `etf_prices` 저장은 `(symbol, date)` bulk upsert로 하고, 실패하면 기존 방식으로 처리한다.
    - 10년 단위로 나눠 받을 때 경계 날짜가 빠지던 문제를 고쳤다.
  - 월별
    - 키를 `(symbol, year_month)`로 바꾸고 같은 달 중복 행을 지운다.
    - 지난달과 이번 달을 항상 다시 계산한다.
    - 전체 이력을 다시 받은 심볼은 모든 달을 다시 계산한다.
  - 벤치마크
    - 매 실행마다 일별 데이터의 첫 달부터 전체를 다시 계산한다(첫 달 = 100).
    - 일별 조회는 페이지로 나눠 읽고, 저장은 `(symbol, year_month)` bulk upsert로 한다.
  - 커밋·push(배치 저장소): `0e4f555`(수정), `64bddd7`(종가가 빈 최근 거래일 행 제외)
- 재적재(2026-10-22, 사용자 승인)
  - 백업: 실행 전에 세 테이블을 JSON으로 저장했다(배치 저장소 `backup-2026-10-22/`, git 추적 안 함). 가격 37,688행, 월별 3,749행, 벤치마크 42행이다.
  - 1차 실행: 야후가 최근 거래일(2026-10-21)의 종가를 NaN으로 보내 가격 저장이 심볼마다 마지막 묶음에서 멈췄다. 앞 묶음은 저장됐다. 이 행을 빼도록 고친 뒤 다시 실행했다.
  - 2차 실행: WSL의 `myenv`로 `python batch.py --force-full --skip-metadata --skip-details`를 실행했다. 가격 7종목, 월별 전체 재계산, 벤치마크(VTI 305개월, QQQ 332개월)가 모두 성공했다(성공률 100%).
  - 검증(DB 읽기 전용)
    - VTI 월말 `adj_close/close`가 2023-10의 0.9624부터 2026-06의 0.9975까지 분기마다 오른다. 2025-03 이후에도 배당이 반영된다.
    - 빠졌던 배당이 채워졌다. VTI: 2025-09-29, 2025-12-22, 2026-03-27, 2026-06-26. QQQ: 2025-09-22, 2025-12-22, 2026-03-23.
    - 월별 테이블은 같은 달 중복이 0건이고, 월말이 아닌 행도 0건이다. 행 수는 3,749에서 1,804로 줄었다.
    - 벤치마크는 VTI 2001-06~2026-10, QQQ 1999-03~2026-10이고, 값은 각 달 월말 `adj_close`와 같다(예: 2026-08 = 377.20).
    - 2026-10-21 행에는 7종목 모두 종가가 남아 있다.
    - 가격 행이 37,688에서 37,693으로 5행 늘었다. 분할 다운로드 경계에서 빠졌던 날짜로 보인다(*추정*).
  - 화면: Home 「벤치마크 비교」에서 VTI·QQQ가 포트폴리오와 같은 2023-10부터 그려지고, "시작 달이 다르다"는 알림이 사라졌다.
  - 부제(2026-10-23, 사용자 결정): 첫 줄에 `월별 누적 수익률(수정 종가, 배당 재투자 기준)`으로 표기했다. 포트폴리오 백테스트 수치도 새 수정 종가로 바뀌었다(이전 저장 포트폴리오는 저장 당시 값 그대로다).

## 계산 버그

- `calculateCumulativeReturn` — `return`이 for 루프 **안**에 있어 항상 원소 1개를 반환한다(`backtestCalculator.ts` 389~401행 부근).
- **변동성 연환산이 `√252`다** — `portfolioMetrics.tsx`가 **월간** 시뮬레이션 값으로 수익률을 만들고 일간 계수를 곱한다. 월간이면 `√12`. Sharpe가 이 값을 분모로 쓰므로 같이 틀어진다. *(2026-10-19 코드 읽기로 확인. 실제 수치 비교는 안 했다)*
- **CAGR 기간이 정수 연도다** — `differenceInYears`가 내림이라 2년 11개월이 2년이 된다. 1년 미만이면 CAGR 0. *(코드 읽기로 확인)*
- 같은 파일의 변동성 입력이 「월 수익률」이 아니라 `1 + cumulativeReturn`의 변화율이다 — 수학적으로는 월 수익률과 같지만 이름(`dailyReturns`)이 틀렸다.
- 해결(2026-10-22, 사용자 결정: 월간 √12, CAGR은 실제 개월 수, 표본 표준편차, 무위험 수익률 0 유지, 쓰지 않는 함수 삭제, 테스트 추가)
  - `src/lib/finance/metrics.ts`를 새로 만들었다. `periodReturns`(앞에 0을 넣지 않음), `sampleStdDev`(n-1), `calculateCAGR`(소수 연도), `calculateMaximumDrawdown`, `calculateMonthlyPortfolioMetrics`, `formatPeriodMonths`가 있다. 테스트 22건(`metrics.test.ts`)을 붙였다.
  - 백테스트 지표(`portfolioMetrics.tsx`)가 이 함수를 쓴다. 분석 기간도 "N년 M개월"(같은 개월 수 기준)로 표시한다.
  - `backtestCalculator.ts`에서 쓰지 않는 지표 함수 7개를 지웠다(`calculateDailyReturns`·`calculateDailyReturnsPercent`·`calculateDailyAverageReturn`·`calculateVariance`·`calculateCAGR`·`calculateCumulativeReturn`·`calculateMaximumDrawdown`). 시뮬레이션·리밸런싱 쪽의 쓰지 않는 함수는 2번(시뮬레이션 단일화)에서 다룬다.
  - 브라우저 확인: 3펀드, 2025-10~2026-10 기간에서 누적 +15.20%, CAGR +13.95%(13개월 기준), MDD -5.61%, 변동성 11.37%(이전 공식이면 약 64%), 샤프 1.228이 나왔다.
  - 이 지표는 백테스트 화면 표시용이다. 저장 시 0으로 고정되는 문제는 7번이다.
- 순수 함수 단위 테스트 도입 — 계산 함수(`backtestCalculator.ts`) 테스트는 아직 0개다. *(2026-10-21 사실 갱신: vitest는 설정돼 있고, Home 화면용 테스트 `utils.test.ts`·`benchmarkChartModel.test.ts`·`portfolioPresetsModel.test.ts`·`horizontalScroll.test.ts`가 H-2~M-2에서 추가됐다.)*

## 시뮬레이션 단일화

- 월간 시뮬레이션이 `usePortfolioSimulationMonthly.ts`와 `backtestCalculator.ts`에 **이중 구현**이다.
- `getPerETFMonthlyReturns`가 `backtestCalculator.ts`(export만 하고 호출처 0)와 `riskBubbleCard.tsx`(로컬 함수)에 따로 있다.
- `rebalancePortfolio` ↔ `rebalancePortfolioForChart` 사실상 동일. `DEFAULT_TICKERS`가 `resource.ts` ↔ `etfService.server.ts`에 중복.
- `backtestCalculator.ts`가 520줄(구성·리밸런싱·수익률·지표·날짜 혼재) → `lib/finance/`로 도메인 분리.
- 해결(2026-10-22, 사용자 결정: 소수 주로 통일, 일별 조회 제거, 버블 차트는 1번 규칙)
  - `src/lib/finance/simulation.ts`를 새로 만들었다. `buildMonthlyPriceMap`·`getCommonMonths`·`shouldRebalance`·`simulateMonthlyPortfolio`·`assetMonthlyReturns`가 있고 테스트 S1~S5 등을 붙였다.
  - 규칙: 소수 주로 비중대로 투자하고 현금은 0이다. 첫 달 월말 가격으로 매수하고, 리밸런싱 달에는 그달 가치로 다시 나눈다.
  - 백테스트·상세(`usePortfolioSimulationMonthly`)와 Home(`useMonthlySeries`)이 이 함수 하나를 쓴다. 이전 Home 구현은 가격이 빠진 달을 건너뛰면 다음 달 수익률 비교 대상이 어긋났는데, 함께 없어졌다.
  - 버블 차트는 `annualizedReturnAndRisk`(metrics, 표본 표준편차 × √12, 실제 개월 수 기준 복리)를 쓴다. `riskCalculator.ts`와 카드 안의 중복 함수를 지웠다.
  - 일별 조회 제거: 백테스트 화면의 `useBacktesting`(계산에 쓰이지 않던 일별 가격)과 서버 `getBacktesting`·`getPriceHistory`·`getEtfHistory`, 관련 DTO·쿼리 키를 지웠다. 로딩·오류 표시는 월별 조회 상태를 쓴다.
  - `backtestCalculator.ts` 전체를 지웠다(남은 함수가 위로 옮겨 가거나 쓰이지 않았다). `DEFAULT_TICKERS`는 서버도 `resource.ts`를 쓴다.
  - 확인
    - `pnpm check` 200/200, `pnpm build` 성공
    - 백테스트 실행 시 서버 요청이 월별 하나뿐이다.
    - 3펀드 2025-10~2026-10 결과는 $11,317.20, +13.17%다. 이전 정수 주 방식은 $11,316.32, +13.16%였다.
    - 같은 구성·같은 기간(2023-10~2026-10, 매월 리밸런싱)에서 상세 차트와 Home 3펀드가 모두 +78.12%로 같다.
    - 버블 차트에 3종목이 그려진다. 확인용 행은 삭제했다.

## 서비스 에러 구분

`etfService.server.ts`·`portfolioService.server.ts` 등이 `catch → []/null`이라 실제 장애가 빈 화면으로 위장된다. Result 또는 throw로 구분한다. 배당 NULL 처리와 직결.

- 해결(2026-10-21, 사용자 지시: "서버는 throw, 없음은 null 유지, 저장·삭제 실패 알림, 화면 오류 상태 확인까지")
  - 서버: 8곳(`getETFList`·`getTrends`·`getETFHistoryMonth`·`getBenchmarkForPeriod`·`getPortfolios`·`savePortfolio`·`getPortfolioById`·`deletePortfolio`)이 로그 후 오류를 다시 던진다. 없는 포트폴리오와 uuid 형식이 아닌 id는 `null`로 둔다.
  - 고친 결함: 저장 실패(소유자 검사 실패 포함)가 `null`로 돌아와 성공 알림과 함께 `/portfolio`로 이동하던 것.
  - 함께 고친 결함: `Toaster`가 어디에도 마운트되지 않아 앱의 모든 토스트(저장·삭제 알림 등)가 보이지 않았다. `__root.tsx`에 `top-center`로 마운트했다.
  - 화면
    - 저장 실패는 오류 토스트를 띄우고 이동하지 않는다. 백테스트 결과가 없거나, 수정 중 원본을 불러오지 못했으면 저장하지 않는다.
    - 삭제 실패는 오류 토스트를 띄우고 미리 지운 목록을 되돌린다.
    - `/portfolio` 목록에 오류 상태와 다시 시도를 넣었다. loader 실패가 라우트 오류 화면으로 가지 않게 했다.
    - 수정 화면은 원본 불러오기 실패를 알린다.
    - 상세·백테스트 차트는 벤치마크·월간 데이터 실패를 알린다.
    - Home 세 카드와 빌더 ETF 목록에는 오류 상태가 원래 있었다.
  - 검증: 브라우저에서 해당 서버 함수 요청을 막아 재현했다.
    - 저장: 오류 토스트가 뜨고 화면에 머문다.
    - 삭제: 오류 토스트가 뜨고 항목이 되돌아온다.
    - 목록: 재시도 4회 뒤 오류 상태가 나오고, 다시 시도하면 복구된다.
    - 상세: 벤치마크 실패 안내가 나온다.
    - 수정 화면: 불러오기 실패 토스트가 나온다.
  - 확인하지 못한 것: 실제 DB 장애 상황에서 서버가 던지는 경로(코드로만 확인했다).

## 이름·위치 정리

- 오타: `matToDTO`(→map), `calculatMaximumDrawdown`, `interface/enum/rebanalceFrequency`(→rebalance).
- 훅 명명: HTTP 동사(`useGet*`/`usePost*`)와 도메인 동사 혼용 → 조회 `use<Domain>`, 변이 `use<Verb><Domain>`으로. mutation이 `hooks/query/`에 섞임(`usePostGuestLogin`). 약어 `Etf` ↔ `ETF` 통일.
- 서버 함수 위치: 루트 `server/guestAuthFn.ts`·`sessionFn.ts`를 `server/functions/`로. 게스트 관련 이름을 `guestAuth*`로 정렬.
- Query key 평면 상수 → 팩토리(`{ all, detail(id) }`).
- 결정 지점: 훅 폴더를 query/mutation으로 끝까지 분리할지, 평면화할지 — 착수 시 묻는다.
- 해결(2026-10-22, 사용자 결정: 폴더는 query/mutation 분리 유지, 약어는 ETF만 `Etf`로 하고 DTO는 그대로)
  - 오타: `mapToDTO`, `calculateMaximumDrawdown`, `interface/enum/rebalanceFrequency.ts`
  - 조회 훅: `useGet*` → `use<Domain>`
    - `useBacktesting`, `useBacktestingMonthly`, `useBenchmarks`, `useEtfInfos`, `usePortfolio`, `usePortfolios`, `useTrends`
  - 변이 훅: `usePostGuestLogin` → `hooks/mutation/useGuestLogin`
  - 약어: ETF가 들어간 식별자 29종을 `Etf`로 바꿨다(예: `EtfInfoDTO`, `EtfService`, `getEtfList`). 화면 문구의 "ETF"는 그대로다.
  - 서버 함수 위치와 이름
    - `server/guestAuthFn.ts` → `server/functions/guestAuth.ts`
    - `server/sessionFn.ts` → `server/functions/session.ts`
    - `authGuestService.server.ts`(`AuthGuestService`) → `guestAuthService.server.ts`(`GuestAuthService`)
  - Query key: 도메인별 팩토리(`all`, `list()`, `detail(id)`, `daily(...)`, `monthly(...)`, `period(...)`)로 바꿨다. 포트폴리오 목록·단건이 `portfolios.all` 아래에 모여, 저장·삭제 시 단건 캐시도 함께 무효화된다. 쓰지 않던 `portfolioSave` 키는 지웠다.
  - 확인
    - `pnpm check` 156/156, `pnpm build` 성공
    - 브라우저(3000번): Home, 시장 분석, 내 포트폴리오, 백테스트 실행 → 저장(목록 즉시 갱신) → 상세 → 삭제(토스트), 로그아웃 → 게스트 로그인

## 📦 보류 (착수 미정)

방향은 `product.md` 「확장 방향」. 아래는 기존 설계에서 남길 의존 관계와 결정만이다.

- **1차 (기존 데이터 재활용, 서로 독립)**: 드로다운 차트 · 연/월 수익률 히트맵(`heatMapChart` 래퍼) · 섹터 비중(pieChart).
- **ETF 상세 `/etf/$symbol`**: 섹터 차트 재활용. 단건 조회 `getETFDetail(symbol)`을 새로 만든다 — `getETFList`는 매 호출 전체 테이블을 적재하므로 재사용하지 않는다.
- **2차**: 롤링 수익률/변동성 · 배당 분석(NULL은 「데이터 없음」 처리) · Sortino/Calmar.
- **3차**: 상관관계 매트릭스(자산 10개 이상이면 O(N²) → 서버 계산 검토) → Beta/Alpha(`benchmark_data.monthly_return`, 기간 정렬 필요).
- UI: 포트폴리오 상세가 차트로 과밀해지므로 탭/아코디언 분리. ApexCharts 다중 인스턴스는 `lazy` + `Suspense`.
- 새 DB 테이블은 필요 없다.
