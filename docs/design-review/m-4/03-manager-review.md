# 03. 매니저 검토 — designer 명세 (M-4)

- 작성: manager / 2026-10-21
- 대상: `02-designer.md`(designer `a3ca959e719acd38d`가 직접 저장)
- 판정: **통과. 재요청은 하지 않는다.**

## 1. 검토 기준별 결과

| 기준 | 결과 | 비고 |
|---|---|---|
| home.md M-4 반영 | 반영 | 제목·`lang`·devtools·확인 사항 13을 모두 다뤘다 |
| 확인 사항 13 근거 | 양호 | 설치 버전(0.7.0, lockfile 줄 번호), 플러그인 소스 줄, 제거 대상(JSX와 import)을 적었다. 파싱에 실패하면 조용히 건너뛰는 동작이 있어서, 판정을 빌드 산출물 grep(B2)과 preview 확인(B3)으로 마무리하게 한 점이 적절하다 |
| 범위 이탈 | 결정 필요 1건 | (b) b3는 루트 외에 라우트 파일 6개에 `head`를 추가한다. home.md에는 없던 범위 확장이므로 승인 항목으로 올린다 |
| 추정 표시 | 양호 | 자식 `title`이 루트 값을 덮어쓰는지, devtools DOM 셀렉터를 (가설)로 표시했다 |
| 리뷰어 판정 가능성 | 충분 | 체크리스트 T1~T3, R1~R5, B1~B5, G1~G10이 있고, 작업은 W1~W8로 나눴다. 멈춤 조건도 있다 |

## 2. 매니저가 직접 확인한 것

- 설치된 `@tanstack/devtools-vite` 0.7 패키지 문서(`skills/devtools-vite-plugin/references/vite-options.md` 158~164행)에 `removeDevtoolsOnBuild`의 기본값이 `true`라고 적혀 있다. 설명은 "production 빌드에서 devtools import·JSX 제거"다. designer의 소스 판정과 같다. 다만 실제 빌드 산출물로 확인하기 전까지는 가설이다(B2·B3).
- `package.json`은 devtools 3종을 `"latest"`로 지정한다. 다시 설치하면 버전과 동작이 바뀔 수 있다. 버전 고정 여부는 이번 범위 밖이며 후속 후보로 둔다.

## 3. 사용자 결정으로 올릴 것

- (a) 서비스 이름 `Portfolio Visualizer`와 `<화면명> | Portfolio Visualizer` 형식
- (b) 라우트별 제목 범위: 7개 파일
- (c) devtools: 코드는 바꾸지 않고 자동 제거에 맡기며, 빌드로 확인한다. 확인에 실패하면 멈추고 c2(`import.meta.env.DEV` 조건)로 바꿀지 사용자에게 묻는다.
- 화면명 표기는 h1을 따르기로 했다(홈·시장 분석 등). 사이드바 라벨(`Home`, `시장분석`)은 이번에 바꾸지 않는다.

## 4. 인계 메모

- 작업 순서: W1~W8(파일 단위) → 빌드 확인(B1~B5, `pnpm build` 후 `pnpm preview`) → gpt-reviewer → 문서 갱신(`home.md` 문장표)
- 기준 커밋은 `e2ea68b`다.

## 5. 재요청

없음.
