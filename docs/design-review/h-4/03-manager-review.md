# 03. 매니저 검토 — designer 명세 (H-4)

- 작성: manager / 2026-10-20
- 대상: `02-designer.md`. designer `a9a3e55c816ae1ac2`가 직접 저장했다(17절).
- 판정: **통과. 재요청은 하지 않는다.** 아래 4절의 항목은 사용자 결정으로 올린다.

## 1. 검토 기준별 결과

| 기준 | 결과 | 비고 |
|---|---|---|
| home.md H-4 반영 | 반영 | CTA를 항상 노출하고, 빈 상태 카드를 축소하며 CTA 중복을 없앤다. 게스트 안내 강조, 로딩 높이(CLS), `h1` 구성도 다룬다. 이 중 게스트 안내 문구는 차이 C 때문에 바꿨다 |
| 차이 A·B·C 반영 | 반영 | A는 오류 카드를 H-3 형식으로 통일해 해결한다(f). B는 g0(로직 유지)로 두고, g2는 별도 작업으로 제안한다. C는 문구를 사실에 맞게 바꾼다(c2) |
| 확정 규칙 준수 | 준수. 1건은 확인 필요 | `ui/*`·auth·서버·다른 Home 카드는 diff 0이다(G1~G5). Button은 default `h-12`·`rounded-full`이고, 새 토큰은 없다. 다만 바깥 카드를 `rounded-xl`로 통일한 것은 research의 "Card `rounded-lg`"와 다르다. 이웃 카드와 맞추려고 의도한 선택이며 승인 항목으로 올린다 |
| 범위 이탈 | 없음 | 변경 파일은 `titleComponent.tsx`·`portfolioList.tsx` 2개다. 목록 분기(M-3)는 diff 0이다(Q22) |
| 추정 표시 | 양호 | 높이는 계산값이고, `Button asChild` + `Link` 동작, `refetch` 후 상태는 가설로 표시했다. 효과가 작다는 점도 계산값으로 솔직히 밝혔다 |
| 리뷰어 판정 가능성 | 충분 | Q1~Q28, G1~G12, CLS 측정 방법(8절), 800·375 기준(10절)이 있다. 새 순수 함수가 없어서 테스트 예시가 없다는 점도 명시했다 |

## 2. 매니저가 직접 확인한 것

- 차이 C를 확인했다. `clearGuestAccount`·`getGuestAccountInfo`의 호출처는 0곳이다(grep).
- 같은 거짓 문구가 `src/routes/login.tsx` 75행 "게스트 계정은 24시간 후 자동으로 삭제됩니다."에도 있다. Home 쪽 원문은 `titleComponent.tsx` 24행이다.
- Google 로그인은 `auth.ts` 20행 `enabled: process.env.NODE_ENV !== 'production'`이다. `login.tsx` 69행도 development 조건이다. 여기서 designer는 "프로덕션 사용자는 모두 게스트"라고 결론냈다. 매니저는 다른 가입 경로가 없다는 것까지는 전수 확인하지 않았으므로 이 결론은 *추정*으로 다룬다.

## 3. 정오표

없음.

## 4. 사용자 결정으로 올릴 것

- (a)~(h)의 추천안, `login.tsx`를 포함할지, g2를 별도 작업으로 등록할지
- 바깥 카드 반경: `rounded-xl` 통일 vs research 기준인 `rounded-lg`(확인 사항 12)
- 효과: 첫 화면 높이 절약이 작다(800×600에서 약 16~33px 위로, 375에서는 약 16~56px 아래로, 계산값). 이 작업의 가치는 CTA 상시 노출, 사실에 맞는 안내, 로딩 이동 감소다.

## 5. 인계 메모

- 작업은 T1 `titleComponent.tsx`와 T2 `portfolioList.tsx`를 병렬로 진행한다. 이어서 gpt-reviewer(Q1~Q28, G1~G12), 문서 갱신(16절 문장표, `research.md`의 게스트 사실과 문구 규칙) 순서다.
- Q13: `refetch` 후에도 반응이 없으면 멈추고 보고한다. 훅은 수정하지 않는다.
- (e)를 포함하면 14절 재현 기록을 리뷰어 판정 대상에 넣는다.

## 6. 재요청

없음.
