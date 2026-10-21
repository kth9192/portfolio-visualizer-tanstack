# M-4 요약 — 현재 합의안과 승인 상태

- 작성: 메인 세션 (매니저 보고를 옮겨 적음)
- 근거: `01-manager-brief.md`, `02-designer.md`, `03-manager-review.md`
- designer agent ID: `a3ca959e719acd38d`. 명세는 매니저 검토를 통과했고 재요청은 없었다. 기준 커밋 e2ea68b.

## 핵심

- 확인 사항 13(devtools): 설치된 `@tanstack/devtools-vite` 0.7.0은 `removeDevtoolsOnBuild` 기본값이 `true`라서 빌드할 때 `TanStackDevtools`를 지운다.
  - designer가 소스로 확인했다. 메인 세션도 `dist/esm/plugin.js` 21행 기본값과 150행 적용 조건(`command !== "serve" || mode === "production"`)을 확인했다.
  - 다만 파싱 실패 시 조용히 건너뛰므로, `pnpm build` 산출물 grep(B2)과 `pnpm preview` 화면 확인(B3) 전까지는 가설이다.
- 탭 제목: 루트 `Portfolio Visualizer`, 각 라우트 `<화면명> | Portfolio Visualizer`. 서비스 이름의 근거는 `gnb.tsx`·`login.tsx`다.
- 라우트별 `head`: 루트, `/`, `/backtesting`, `/portfolio`, `/portfolio/$id`, `/market`, `/login` 7개 파일. 화면명은 각 h1을 따른다. `/portfolio/$id`는 정적 제목이다.
- `<html lang="ko">`: 숫자·날짜 포맷은 코드에서 로케일을 직접 지정하므로 영향이 없다.

## 승인 항목 (2026-10-21 사용자가 1~7 모두 매니저 추천대로 "예")

1. 명세 `02-designer.md` 전체를 승인하는가?
2. (a) 탭 제목을 `Portfolio Visualizer`(루트)와 `<화면명> | Portfolio Visualizer`(라우트) 형식으로 하는가?
3. (b) 라우트별 제목을 7개 파일에 모두 넣는가? (home.md보다 범위가 넓어짐. 아니오면 루트만)
4. `<html lang>`을 `ko`로 바꾸는가?
5. (c) devtools는 코드를 바꾸지 않고 플러그인의 빌드 시 자동 제거에 맡기고, `pnpm build`·`preview`로 확인하는가? (산출물에 남으면 멈추고 `import.meta.env.DEV` 조건을 넣을지 다시 묻는다)
6. 화면명은 h1을 따르고, 사이드바 라벨(`Home`, `시장분석`)과의 표기 차이는 이번에 고치지 않는가?
7. `/portfolio/$id` 동적 제목, devtools 패키지 `"latest"` 고정, `capSortedTable`의 로케일 미지정 `toLocaleString()`은 후속 후보로만 두는가?

## 다음 단계

[승인] → 구현 인계(`docs/handoff/m-4.md`) → 구현 → gpt-reviewer 교차 검토 → 문서 갱신 → 커밋.

## 결과 (2026-10-21)

- 7개 파일을 구현했다(+8/-2). `pnpm build` 산출물에서 devtools 문자열 0건, preview에서 devtools 노드 0개, dev에서는 devtools 버튼이 보인다.
- 교차 검토(`04-review.md`)는 바로 반영 가능, 코드 결함 0건이다. R5·B5와 `/portfolio/$id` 클라이언트 이동은 미확인으로 남았다.
- `docs/design/home.md`의 M-4, 표 G, 확인 사항 13을 해결로 갱신했다.
