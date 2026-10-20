# 03. 매니저 검토 — designer 명세 (H-5 + M-1)

- 작성: manager / 2026-10-20
- 대상: `02-designer.md` (designer `a9081f65d9d7364f4`가 직접 저장)
- 위임 요지: `01-manager-brief.md` 「위임 기록」
- 판정: **통과, 재요청 없음.** 다른 절을 잘못 가리킨 번호 1건은 아래 3절 정오표로 확정한다.

## 1. 검토 기준별 결과

| 기준 | 결과 | 비고 |
|---|---|---|
| home.md H-5·M-1 반영 | 반영 | 다음 항목을 모두 다뤘다: 5칸 점과 `aria-label`, destructive 제거(확인 사항 9), 티커 칩과 비중, 버튼 이름, 행 전체 클릭, 로딩, 설명 `text-sm`, 375px |
| 차이 A·B·C·12번 반영 | 반영 | A는 a2 대비 미달 근거로, B는 c1 툴팁 제거로, C는 e1 로딩 표시 제거로 이어졌다. 12번은 결정 (b)로 올렸다 |
| 확정 규칙 준수 | 준수 | 새 토큰과 무채색 하드코딩이 없다. `badge.tsx`·`CustomTooltip`·`ui/tooltip.tsx`·`portfolioPreset.ts`·`utils.ts` 기존 함수를 고치지 않는다(G1~G4). 카드 `rounded-xl`도 그대로 둔다(G6) |
| 범위 이탈 | 없음 | 변경 파일은 `portfolioPresets.tsx` 하나와 신규 model·test 두 개뿐이다(G11) |
| 추정 표시 | 양호 | 800px 칩 줄바꿈, `Badge overflow-hidden`, 포커스 링과 구분선 겹침, `role="img"` 읽기, `Link search` 타입을 (추정)/(가설)로 표시했다 |
| 리뷰어 판정 가능성 | 충분 | P1~P21과 G1~G12 각각에 확인 방법과 통과 조건이 있다. 예시 표는 W1~W14, R1~R6, L1~L3, D1~D3이다. 800px·375px 기준(10절)이 있다 |

## 2. 매니저가 직접 확인한 것

- e1의 전제, 즉 "요청 수 불변"은 맞다. `useGetEtfInfos`를 `trendList.tsx` 55행과 `portfolioList.tsx` 23행에서도 호출한다. 그래서 `portfolioPresets`에서 이 호출을 빼도 Home의 ETF 정보 요청은 그대로 일어난다(캐시 공유는 *추정*).
- `riskTypeToKorean`의 사용처는 `portfolioPresets.tsx` 한 곳이다. 명세는 `riskType.ts`를 고치지 않고(G3), 라벨은 model의 `riskDisplay`에서 그대로 가져다 쓴다.
- d1(행 전체 링크)은 `navigate` 호출을 `Link`로 바꾼다. 이동 경로 `/backtesting?presetId={id}`는 그대로다. `Link`의 `search` 타입이 통과하는지는 구현 때 tsc로 확인한다(G10).

## 3. 정오표

| 명세 위치 | 적힌 것 | 바른 것 |
|---|---|---|
| 3절 (c) 마지막 문장 | "c2 선택 시 15절 P9·P11 판정을 …" | 12절 P9·P10 (P10은 로딩 판정) |

## 4. 사용자 결정으로 올릴 것

- 결정 (a)~(e)와 (f1·f2). 명세 3절에 있다.
- c1(툴팁 제거)을 고르면 Home에서 ETF 정식 이름을 볼 방법이 없어진다. 이름은 백테스트 화면에서 확인한다. 사용자가 이 점을 알고 결정해야 한다.
- 375px에서 이름과 배지가 두 줄로 갈라지는 행이 생길 수 있다(계산값). 명세는 이를 허용으로 정했다.

## 5. 인계 때 반영할 메모

- 작업 순서: ① `portfolioPresetsModel.ts`와 테스트 → ② `portfolioPresets.tsx` → gpt-reviewer(12절 P1~P21, G1~G12) → 문서 갱신(13.3 문장표, `research.md` 필요 시).
- 범위 밖 파일을 고쳐야 하는 상황이 되면 멈추고 사용자에게 묻는다. 예: `Badge`의 `overflow-hidden` 때문에 점이 잘려 `badge.tsx`를 고쳐야 하는 경우.
- H-4는 `index.tsx`와 `titleComponent.tsx`를 고친다. 이번 작업은 두 파일을 건드리지 않으므로 순서상 충돌이 없다.

## 6. 재요청

없음. 같은 designer에게 이어 보낼 수 있다(SendMessage 사용 가능, ID `a9081f65d9d7364f4`).
