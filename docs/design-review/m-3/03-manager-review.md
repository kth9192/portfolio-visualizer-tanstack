# 03. 매니저 검토 — designer 명세 (M-3)

- 작성: manager / 2026-10-21
- 대상: `02-designer.md`. designer `a9d5f1a2b57b8b951`가 직접 저장했다.
- 판정: **통과, 재요청 없음.** 다만 designer가 찾은 저장 로직 결함은 화면 작업만으로 해결되지 않는다. 이 결함은 범위 결정으로 사용자에게 올린다(3절).

## 1. 검토 기준별 결과

| 기준 | 결과 | 비고 |
|---|---|---|
| home.md M-3 반영 | 반영 | 라벨, 지표, 링크, 자산 수, 티커·툴팁, 반경(확인 사항 11·12)을 모두 다뤘다 |
| 차이 A·B·C 반영 | 반영, 보강 | A(단위)는 `totalReturn`만 쓰므로 변환할 필요가 없다. B(정확성)는 CAGR·MDD를 노출하지 않는 것으로 피했다. C(반경)는 b3로 research 문장을 실제 값에 맞춘다 |
| 확정 규칙 준수 | 준수 | `formatSignedPercent`·`formatUsd`·`formatWeightPercent`를 재사용한다. `ui/*`, `CustomTooltip`, utils의 기존 함수, DTO, 계산 코드는 diff 0이다(G 항목). 새 토큰은 없다 |
| 범위 이탈 | 없음. 확장 제안 1건 | (g) 초기 금액·기간 줄은 home.md에 없던 추가 제안이다. 결정 항목으로 올린다 |
| 추정 표시 | 양호 | `startDate` 타입 복원, `Intl` 반올림, `line-clamp`, hover 배경에서의 대비, 음수 구간 데이터에 가설 표시가 붙어 있다 |
| 리뷰어 판정 가능성 | 충분 | 예시 표(M·P·I·L), 콘솔 측정(8절), 게스트 데이터 준비 절차(9절), 체크리스트(10절, G1~G14), 멈춤 조건 7개가 있다 |

## 2. 매니저가 직접 확인한 것

- **저장 결함을 확인했다.** `src/routes/_authenticated/backtesting/index.tsx` 195~202행의 `handleSave`는 `metrics`를 `{ totalReturn: lastItem.cumulativeReturnsPercent, cagr: 0, mdd: 0, volatility: 0, sharpRatio: 0, finalAmount: lastItem.portfolioValue }`로 저장한다. 그래서 DB에 들어 있는 의미 있는 지표는 누적 수익률(퍼센트)과 최종 금액뿐이다. 01 브리프의 차이 A는 화면에 표시하는 쪽(`portfolioMetrics.tsx`)의 단위였다. 저장 경로는 이와 다르다는 것을 designer가 바로잡았다.
- 범위 밖 제안 중 P2(상세 페이지 `cagr`·`mdd` 단위 오류)와 P3(`portfolioAgent.ts`의 `finalAmount*100`)은 designer가 코드로 확인한 내용이다. 매니저는 다시 확인하지 않았다.
- 반경: `rounded-xl`을 `ui/card.tsx`를 포함해 앱 전체에서 쓴다는 점은 01 브리프의 grep 결과와 같다.

## 3. 사용자 결정으로 올릴 것

- (a)~(g)의 추천안
- **저장 결함(P1)과 상세 페이지 단위(P2)를 어떻게 다룰지.** 결함을 그대로 두면 상세 페이지는 계속 모든 포트폴리오를 CAGR·MDD "0%"로 보여 준다. 고치려면 저장 로직을 바꿔야 하므로 M-3(화면) 범위 밖이다. 이미 저장된 포트폴리오는 값이 0이라서, 고친 뒤 다시 저장하거나 다시 계산하지 않으면 그대로 남는다(*추정*). `plan.md` 「계산 버그」(열린 작업 1)와 같은 성격이다.
- 반경 b3: 코드는 바꾸지 않고 `research.md` 문장만 고친다. 그러면 H-4 승인 10번에서 미뤄 둔 결정이 정리된다.

## 4. 인계 메모

- 작업 순서: ① `portfolioListModel.ts` + 테스트 → ② `portfolioList.tsx`(목록 분기만) → gpt-reviewer → 문서 갱신
  - 문서 갱신 대상: 13절 문장표, `research.md` 반경 문장(b3), `decisions.md`, `plan.md` P1·P2 등록(승인 시)
- 800px·375px 검증은 카드 단위와 `main` 기준 넘침을 함께 본다. 브라우저 데이터 준비는 9절 절차를 따른다.
- 기준 커밋은 `2902718`이다.

## 5. 재요청

없음.
