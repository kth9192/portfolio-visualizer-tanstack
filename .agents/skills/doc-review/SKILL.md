---
name: doc-review
description: Review repository documentation and code-comment changes against evidence and existing decisions, then record verification for the Stop gate. Use after editing repository documentation or code, including when the gate requests review. Does not authorize product-code changes.
---

# 문서 변경 검토

저장소 루트에서 실행한다. 현재 요청의 승인 범위는 AGENTS.md와 사용자 대화로 확인한다.

1. `node scripts/doc-review-check.mjs --snapshot`으로 changed 목록을 얻는다. `git diff --stat`으로 범위를 보고 관련 경로의 staged·unstaged diff와 새 파일을 읽는다. 남의 기존 변경도 검토 범위에 포함되지만 임의로 수정하지 않는다.

게이트는 편집 훅이 `.doc-review/touched.json`을 남긴 턴에만 걸린다. 편집 없는 턴은 미검증 변경을 한 줄로 알리고 통과하므로, 남이 작업 중인 파일이 질문 턴을 막지 않는다. 알림이 보이면 그 변경의 주인을 확인하고, 내 편집이면 이 절차로 검토한다.
2. 추가·수정·삭제된 주장과 코드 주석을 대조한다. 사실의 근거(코드 위치·도구 결과·출처)를 확인하고, 제안·사용자 합의·실측·미검증을 구분한다. 종료 판정과 과거 결정을 추정해 쓰지 않는다.
3. 현재 사실의 정본은 한 곳만 유지한다. 코드에서 파생되는 설명이나 상태·숫자 복사본을 늘리지 않는다. 정정은 옛 문장을 교체하고, 보존할 기각 이유·외부 관측만 이력에 남긴다. 문서 삭제·이동 시 코드 주석의 참조도 검색한다.
4. 필요한 수정을 마친 뒤 다음 필드를 담은 JSON을 표준 입력으로 `node scripts/doc-review-check.mjs --record`에 넘긴다(예: `node scripts/doc-review-check.mjs --record <<'EOF' … EOF`). `files`는 changed 배열 전체다. 수정으로 목록이 바뀌었으면 실패 메시지의 빠짐·남음을 보고 맞춘다. fingerprint는 적지 않는다 — 스크립트가 기록 시점의 snapshot으로 채운다.

```json
{
  "files": [],
  "scope": "검토 범위와 기존 변경의 구분",
  "evidence": "변경된 주요 주장을 확인한 파일·절·도구 결과. 읽지 않은 대상을 확인했다고 쓰지 않는다",
  "authorization": "이번 요청으로 승인된 범위. 미합의 결정을 합의로 바꾸지 않았는지",
  "duplication": "중복·파생값·낡은 참조를 어떻게 확인하거나 제거했는지",
  "limitations": "미검증 항목·남은 문제. 정적 검사 통과와 실제 실행을 구분"
}
```

5. `--record`가 검토 기록 검사, `CHECKS`에 등록된 정적 검사, `.doc-review/review.json`과 receipt 작성을 한 번에 한다. 실패하면 원인을 해결하고 재검토한 뒤 다시 실행한다. 통과 후 파일을 바꾸면 다시 실행한다. `.doc-review/review.json`을 직접 쓴 경우에는 기존처럼 `--verify`로 검증한다.

receipt를 직접 만들거나 수정하지 않는다. 검토 내용을 채우지 않은 템플릿을 통과 기록으로 쓰지 않는다. 검토 기록은 모델의 판단이며 사실의 진위를 기계적으로 보증하지 않는다. 실패를 해결할 수 없으면 훅을 끄거나 성공으로 보고하지 말고 사용자에게 구체적인 장애를 알린다.
