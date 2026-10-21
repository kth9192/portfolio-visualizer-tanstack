# M-4 교차 검토 (문서 제목·lang·devtools)

- 검토: reviewer(Claude, agent ID `a267ac7fcc7f0d705`), GPT(codex exec read-only, session `01a15d7a-30b4-74a0-97ee-724ce3a4ac64`), 2026-10-21
- 기준 커밋 `e2ea68b`. 변경은 `src/routes` 7개 파일(+8/-2)과 `docs/decisions.md`
- 판정 기준: `docs/handoff/m-4.md` 검증 목록과 추가 판정 (1)(2), 명세 `docs/design-review/m-4/02-designer.md` 6절
- 결론: **바로 반영 가능.** 코드 결함 0건. R5와 B5는 "미확인 + 코드 근거"로 기록한다.
- 본문은 리뷰어 보고를 메인 세션이 저장했다(리뷰어는 파일 쓰기 권한이 없다).

## 기계적 검증 (리뷰어가 다시 실행)

- `pnpm check`(tsc → eslint → design-check → vitest)는 종료 코드 0이다.
  - eslint는 오류 0, 경고 12건이다. 경고는 모두 기존 것이고 M-4 파일에는 없다.
  - vitest는 129/129 통과했다.
- prettier는 `pnpm check`에 포함되지 않는다. 메인 세션이 보고한 6개 파일의 경고는 기존 줄바꿈 문제이고 변경한 줄과 관계없다.

## 검증 목록 판정

| ID | 판정 | 근거 |
|---|---|---|
| T1 | 통과 | `src`에서 `TanStack Start Starter`는 0건이다. `__root.tsx:31`에 `title: 'Portfolio Visualizer'` 1건 |
| T2 | 통과 | `__root.tsx:48`에 `lang="ko"` 1건, `lang="en"` 0건 |
| T3 | 통과 | 6개 파일에 각 1건(`login.tsx:9`, `_authenticated/index.tsx:10`, `backtesting/index.tsx:28`, `portfolio/index.tsx:9`, `portfolio/$id.tsx:119`, `market/index.tsx:15`). 문자열과 구분자가 표와 같다 |
| R1 | 통과(참고) | 메인 세션은 preview(프로덕션 빌드)로 전 경로를 측정했고, dev에서는 `/`만 확인했다. `head`는 dev와 prod가 같은 코드 경로를 쓰므로 preview 측정으로 갈음한다 |
| R2 | 통과 | `document.head` 안 `<title>`은 항상 1개이고 루트 값이 남지 않는다. SSR HTML에도 1개다. 문서 전체에서 `<title>`이 더 많은 것은 ApexCharts SVG 때문이다 |
| R3 | 통과 | 사이드바로 `/` → `/portfolio` → `/market` → `/`로 이동할 때마다 새로고침 없이 제목이 바뀐다 |
| R4 | 통과 | preview SSR HTML 4개 경로와 dev 모두 `lang="ko"`다 |
| R5 | 미확인(막지 않음) | 변경 전후 스크린샷 비교가 없다. 코드 근거는 아래와 같다 |
| B1 | 통과 | `pnpm build`가 성공했고, 로그에 "[@tanstack/devtools-vite] Removed devtools code from: /src/routes/__root.tsx"가 찍혔다 |
| B2 | 통과 | dist에서 devtools 패턴 grep 결과 0건 |
| B3 | 통과 | preview DOM에 devtools 노드가 0개다. SSR `/login`은 `lang="ko"`이고 title이 1개다 |
| B4 | 통과 | dev(3001) 오른쪽 아래에 devtools 버튼이 보인다 |
| B5 | 미확인(보조) | 접근성 트리와 번역 제안을 확인한 기록이 없다 |
| G1 | 통과 | hunk는 `__root.tsx` 31·48행 교체와 라우트 6개의 `head` 1줄 추가뿐이다 |
| G2 | 통과(문구 참고) | `vite.config.ts`·`package.json`·`pnpm-lock.yaml` diff 0. nitro는 기준 커밋에 이미 있다 |
| G3 | 통과 | `src/components`·`src/lib`·`src/styles.css`·`src/interface` diff 0 |
| G4·G5 | 통과 | `pnpm check`(design-check 포함) 종료 코드 0 |
| G6 | 통과 | 추적 파일 변경은 소스 7개와 `docs/decisions.md`뿐이다 |
| G7 | 통과 | `src/routeTree.gen.ts` diff 0 |
| G8 | 통과 | HEAD가 `e2ea68b`다 |
| G9 | 통과 | 추가한 줄에 `console.`이 0건이다 |
| G10 | 통과 | 404 제목은 `Portfolio Visualizer`다 |
| 추가 (1) | 통과 | 빌드 로그만으로 판정하지 않았다. B2 grep과 B3 DOM·SSR 결과를 첨부했다 |
| 추가 (2) | 통과 | `TanStackDevtools` 블록(58~68행) diff 0. 설치 버전은 0.7.0이고 `removeDevtoolsOnBuild ?? true`를 확인했다 |

R5의 코드 근거(코드 확인):

1. 공용 포매터는 로케일을 `en-US`로 직접 지정한다.
2. `capSortedTable.tsx:103`의 `toLocaleString()`은 로케일을 지정하지 않아 브라우저 로케일을 따르며, `<html lang>`과는 관계없다. 기존 코드다.
3. 폰트는 Pretendard가 먼저 적용되고(`styles.css:105`), `:lang` CSS 규칙은 없다.

## 지적 사항 (모두 참고)

| 위치 | 문제 | 출처 | 확인 결과 |
|---|---|---|---|
| 인계·명세의 G2 | 기준 커밋에 nitro가 이미 있어서 "nitro grep 0건"은 그대로 읽으면 항상 실패한다. "diff에 nitro 추가 0"이 맞다 | GPT | 채택. 문구 문제이고 구현은 통과다 |
| 결정 6번 | "화면명은 h1을 따른다"고 했지만, 일부 h1은 인사말·서비스명·포트폴리오 이름이다. 제목은 결정 3번의 목록과 정확히 같다 | 둘 다 | 고칠 것 없음 |
| R1 | dev에서는 `/`만 확인했다 | GPT | 근거가 충분해 통과로 처리 |
| R5·B5 | 미확인 | 둘 다 | 회귀할 코드 경로가 없음 |
| `/portfolio/$id` 클라이언트 이동 | 미확인. R3 필수 경로가 아니고 SSR 제목은 확인했다 | 둘 다 | 근거 확인 |

## 기각한 지적

- (GPT) G4·G5 미확인: 리뷰어가 `pnpm check`를 다시 실행했고 종료 코드 0이다.
- (GPT) G6의 미추적 로컬 설정 파일: 전역 gitignore 대상이라 작업 변경과 관계없다.

## 두 모델 의견이 갈린 부분

- R1: GPT는 미확인으로 봤다. 리뷰어는 preview에서 전 경로를 측정했으므로 통과로 봤다.
- R5: 둘 다 미확인이다. 리뷰어는 영향을 줄 코드 경로가 없어 완료를 막지 않는다고 판단했다.
- G2: GPT는 문구대로면 실패라고 봤다. 리뷰어는 통과로 보고 문구만 정정 대상으로 남겼다.

## 후속 (결정하지 않음)

- 명세·인계의 G2 문구 정정
- 결정 6번 "h1 표기를 따른다"의 범위를 분명히 하기
- 인계 문서의 후속 후보는 그대로 둔다
