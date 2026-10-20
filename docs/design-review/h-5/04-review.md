# 04. gpt-reviewer 검토 — H-5 + M-1 구현

- 검토: gpt-reviewer (agent ID `af9f4f4818b652b48`), 2026-10-20. GPT session id `01a15858-cea9-7982-a440-8949ce453e9b`
- 저장: 메인 세션
- 기준: `02-designer.md` 12절(P1~P21, G1~G12), `docs/handoff/h-5.md`의 추가 판정
- **GPT 교차 검토 완료**: `reviewer.md`를 CLI 방식(`codex exec -s read-only`)으로 바꾼 뒤 처음으로 GPT 독립 검토가 실제로 수행됐다.

## 1차 결론: 수정 후 재검토 필요 (경미 1건)

| 항목 | 지적 | 출처 | 조치 |
|---|---|---|---|
| 추가 판정 (1) | 테스트 L1·L2가 한 `it`에 묶여 9절 표와 1:1로 대응하지 않는다 | GPT만, 리뷰어 채택 | `it.each`로 나눴다 |
| 참고 | W11(`0`)은 `Math.abs`의 `-0` 방지를 검증하지 못한다 | GPT만 | W11b(`-0` → `0%`)를 추가했다. `Math.abs`가 없으면 `-0`이 나오는 것을 확인했다 |
| 개선 권장 | 포커스 링 아래 변이 다음 행 구분선에 1px 가려질 수 있다(추정) | Claude만 | 800px에서 실제 Tab으로 확인했다. 링이 네 변 모두 이어져 보여서 `ring-inset`은 쓰지 않았다 |

## 명세 이탈 판단 (둘 다 타당, 두 모델 동의)

- Link의 `after:rounded-lg`를 뺐다. `--radius-lg` 20px 곡선 때문에 모서리 안쪽 4px 지점이 클릭 영역 밖으로 빠졌다. after는 투명하므로 각지게 둬도 보이는 변화가 없다.
- Link에 `text-foreground`를 붙였다. 전역 `a` 색은 `@layer base`에 있어 utilities 층의 `text-foreground`가 평상시와 hover 모두에서 이긴다.

## 기각한 지적

- (GPT) G11·추가 판정 (2) 실패 주장은 기각했다. 근거로 든 `.claude/settings.local.json`은 git이 무시하는 파일이다. `docs/*`는 매니저가 쓴 문서다. 코드 변경 파일은 목록과 정확히 같다.

## 참고 (결정 대기, 이번에는 고치지 않음)

- 행이 `rounded-lg`이고 `divide-y` 구분선이 붙어 있어, 구분선 양 끝이 휘어 보일 수 있다(명세 5.2의 조합).
- stretched link가 설명·칩을 덮어 텍스트를 드래그로 선택할 수 없다(승인 d의 절충).
- `defaultPreload: 'intent'` 때문에 행에 마우스를 올리면 `/backtesting`을 미리 불러온다(다른 Link와 같은 동작, 추정).
- 알 수 없는 `riskType`이 들어오면 aria-label이 `undefined단계`가 된다. 지금 입력은 정적 enum이고 D3가 검사하므로 현재 결함은 아니다.

## 재검토: 실패 0건, 바로 반영 가능

같은 리뷰어와 같은 GPT 대화(resume)로 진행했다.

| 항목 | 이전 → 새 판정 |
|---|---|
| 추가 판정 (1) | 실패 → 통과. L1·L2가 별도로 실행된다 |
| W11 `-0` 검증 공백 | 참고 → 해소. W11b가 `Math.abs`를 실제로 검증한다 |
| P13 포커스 링 겹침 | 개선 권장 → 통과. `ring-inset` 없이 두는 판단이 맞다 |
| P4 흑백, P10 Network 차단, G7 폼 채움 실동작 | 변동 없음. 브라우저 미확인으로 남는다 |
