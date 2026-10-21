# 01. 매니저 브리프 — M-3 내 포트폴리오 목록의 표기 일관성

- 작성: manager / 2026-10-21
- 진행 방식: 앞선 작업과 같다. 기획 단계는 생략하고 designer를 새로 부른다. 사용자가 정한 순서는 M-3 → M-4 → L-1이다.
- 기준 커밋: `2902718`(M-2 종료)
- designer agent ID: `a9d5f1a2b57b8b951` (2026-10-21 새로 호출). 이 작업에서 다시 요청할 일이 생기면 이 ID로 SendMessage를 보낸다.

## 목표

Home 「내 포트폴리오」 목록에서 각 포트폴리오의 숫자가 무엇인지(최종 평가액, 성과) 바로 읽히게 한다. 링크·티커·카드 모양은 같은 화면의 다른 카드와 맞춘다.

## 범위

- 포함(home.md M-3의 남은 문제)
  - 평가액 라벨 "최종 평가액"
  - 수익률·최대 낙폭 노출(확인 사항 11)
  - 제목 링크 스타일
  - `{n}개의 자산` 색
  - 티커 `[ VTI ]` 표기와 마우스 전용 툴팁(H-5에서 추천 포트폴리오만 칩으로 바꿨다)
  - Home 카드 `rounded-xl` 통일(확인 사항 12)
- 바꾸지 않음
  - H-2: 평가액 `formatUsd`
  - H-4: 로딩·오류·빈 상태 카드, CTA, 게스트 안내
  - H-5: 추천 포트폴리오 칩(일관성 기준으로만 참고)
  - `CustomTooltip`, `ui/*`

## 확정 규칙

- `docs/research.md` 「스타일 시스템」, `docs/decisions.md`
  - 금액·퍼센트는 `utils.ts` 포매터를 쓴다. 비중은 H-5의 `formatWeightPercent`(`portfolioPresetsModel.ts`)를 쓴다.
  - 상승은 `green-700`, 하락은 `red-700`이다. 등급 표시에는 의미색을 쓰지 않는다.
  - 무채색 하드코딩과 `style={{}}`는 금지한다. 새 토큰은 없다.

## 코드로 확인한 현재 상태와 home.md와 다른 점

매니저가 2026-10-21에 코드를 읽어 확인했다. 브라우저는 보지 않았다.

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | 평가액 | `1,234.00 $`, 라벨 없음 | H-2에서 `formatUsd`로 바뀌었다(86행). 라벨은 아직 없다 | 일부 반영 |
| 2 | 지표 데이터(확인 사항 11) | 있는지 확인 필요 | `PortfolioDTO.metrics: PortfolioMetricsDTO`에 `totalReturn`, `cagr`, `mdd`, `volatility`, `sharpRatio`, `finalAmount`가 있다(`interface/dto/portfolio.ts` 178~189행). 즉 **값은 있다** | 해결(데이터 존재) |
| 3 | 지표 단위 | (언급 없음) | 단위가 서로 다르다. 저장하는 곳은 `portfolioMetrics.tsx` 194~236행이다. `totalReturn`은 **퍼센트**다(`cumulativeReturn * 100`). `cagr`와 `mdd`는 **비율**이라 화면에서 `* 100`을 곱해 보여 준다(441·462행). 섞어 쓰면 100배 틀린다 | **차이 A (중요)** |
| 4 | 지표의 정확성 | (언급 없음) | `docs/plan.md` 「계산 버그」에 따르면 CAGR 기간이 정수 연도로 잘리고, 변동성은 `√252`로 계산된다(월간이면 `√12`가 맞다). Sharpe도 그 영향을 받는다. `totalReturn`과 `mdd`는 이 목록에 없다. 저장된 값은 **저장 당시 계산값**이고, 계산이 고쳐져도 자동으로 다시 계산되지 않는다(*추정*) | **차이 B (제품 결정)** |
| 5 | 제목 링크 | `underline text-lg` | 같다(73~79행) | 일치 |
| 6 | 자산 개수 | 색 없음 | `text-sm`만 있다(89~91행) | 일치 |
| 7 | 티커 | `[ VTI ]` | 같다. 툴팁에는 longName, holdings, sectors가 들어 있고 트리거에 `tabIndex`가 없다(92~124행). 비중(`asset.weight`)은 데이터에 있지만 표시하지 않는다. H-5에서 추천 포트폴리오는 칩 `VTI 60%`로 바꾸고 툴팁을 없앴다 | 일치 |
| 8 | `useGetEtfInfos` | (언급 없음) | 툴팁 내용 때문에 호출한다(18~22행). 툴팁을 없애도 `trendList`가 같은 훅을 쓰므로 Home 요청 수는 그대로다(*추정*, H-5와 같은 이유) | 참고 |
| 9 | 카드 반경(확인 사항 12) | research 기준 `rounded-lg`인데 Home은 `rounded-xl` | 토큰은 `--radius-lg: 20px`, `--radius-xl: 28px`이다(`styles.css` 133~134행). **`rounded-xl`은 Home만이 아니라 앱 전체에서 쓰고 있다.** 사용처는 `ui/card.tsx`(Card 컴포넌트 자체), `backtesting/*`, `portfolio/*`, `aiAnalyzePanel`, `index.tsx` 벤치마크 카드, `portfolioPresets`, `portfolioList` 4상태다. research의 "Card `rounded-lg`" 문장이 실제 코드와 맞지 않을 가능성이 있다 | **차이 C (제품 결정)** |
| 10 | 범위 겹침 | — | `index.tsx` 22행의 벤치마크 카드 래퍼는 H-3에서 `h2`의 `mb-1`만 바꿨다. 래퍼의 `rounded-xl`은 H-3 범위 밖이었다. `portfolioPresets.tsx` 16행의 카드 래퍼도 H-5에서 `rounded-xl` 그대로 두기로 했다(G6) | 참고 |
| 11 | 목록 구조 | (언급 없음) | 행 구조가 `li > div(이름·설명) + div(평가액·자산 수·티커)`로 좌우 두 덩어리다. 375px 줄바꿈은 확인하지 않았다 | 참고 |

## designer 위임 메시지 (요지)

- 결정 지점
  - (a) 수익률·최대 낙폭 노출 여부와 지표 선택. 단위 차이(차이 A)와 계산 정확성(차이 B)을 반영한다.
  - (b) 반경 통일 방향: Home만 `rounded-lg` / 앱 전체 / research 문장을 실제 값(`rounded-xl`)에 맞춰 고침. 차이 C를 반영한다.
  - (c) 티커 칩과 툴팁: H-5 방식을 따를지
  - (d) 칩 표기에 쓸 `formatWeightPercent`를 어디서 재사용할지
  - (e) 링크·행 클릭 범위
  - (f) 지표 단위 변환을 어디서 할지
  - 그 외
- 산출물은 `02-designer.md`다. 다음을 포함한다.
  - 체크리스트
  - 테스트 예시
  - 800px·375px 기준(카드와 `main` 넘침)
  - 파일 단위 작업 목록과 멈춤 조건
  - 게스트로 포트폴리오를 만드는 절차
