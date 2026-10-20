# 06. gpt-reviewer 교차 검토 — H-2 구현

- 검토: gpt-reviewer (Claude 자체 검토 + GPT 독립 검토), 2026-10-19
- 저장: 메인 세션 (매니저 대신 보고를 받아 옮겼다)
- 기준: `04-designer.md` 10절(R1~R14, G1~G8), `docs/handoff/h-2.md` T4 추가 판정 (1)~(4)
- 대상: `src/lib/utils.ts`, `src/lib/utils.test.ts`(새 파일), `src/components/home/trendList.tsx`, `src/components/home/portfolioList.tsx`

## 결과

- 1차 결론: **수정 후 재검토 필요.** R9 실패 1건. 두 모델이 독립적으로 같은 판정을 냈다.
  - `trendList.tsx` 65행 주석에 앞에 `수정`이 없는 `종가`가 2번 있었다. HEAD에 원래 있던 줄이다.
- 조치: 메인 세션이 주석을 `수정 종가`로 고쳤다. `grep -n 종가` 결과는 65·138·226행이고 모두 `수정 종가`다. `pnpm check` 종료 코드 0. 주석 한 줄이라 리뷰어를 다시 돌리지 않고 grep으로 확인했다.
- 그 밖의 항목(R1~R8, R10~R14, G1~G8, 추가 판정 (1)~(4))은 통과다. R10·R11·R12는 실데이터·화면으로 재현하지 못해 코드 경로로 판정했다. R6·R14는 접근성 패널을 보지 않고 코드로 판정했다.
- 기계적 검증: tsc 오류 0. eslint 오류 0(경고 12건은 모두 변경 파일 밖). design-check 통과. vitest 28/28 통과.

## 참고 지적

- prettier 미정렬(Claude만 지적): 새로 쓴 줄 2곳은 고쳤다. 134행 `h2`와 `portfolioList.tsx` 47·119행은 HEAD부터 있던 미정렬이라 그대로 뒀다. prettier는 `check` 밖이다(`format:check`).

## 기각한 지적 (GPT)

- "`differenceInCalendarDays`는 로컬 달력 기준"이라는 지적은 기각했다. 날짜가 `@db.Date`(UTC 자정)라 두 날짜가 같은 양만큼 밀리고, 일수 차이는 변하지 않는다.
- "G2·추가 판정 (4)를 작업 트리 전체 기준으로 실패"로 본 판정은 기각했다. 위임 지시대로 코드 파일 기준으로 판정했고, `src/` 변경은 4개 파일뿐이다.
- R5·R6·R7·R14·G5를 "판정 불가"로 둔 것은 GPT 샌드박스의 한계다. `pnpm check`와 메인 세션의 800px 브라우저 측정으로 판정했다.

## 운영 메모

- codex MCP 도구가 리뷰어 세션에 노출되지 않았다. 그래서 리뷰어가 codex CLI(`codex exec -s read-only`)로 GPT를 1회 호출했다. 이후 세션에서도 codex MCP 서버 연결 실패(`Connection closed`)가 보고됐다.
- 미검증: 375px(M-2 이후), 스크린리더 실기기, R10·R11 실데이터 재현, R12 화면.
