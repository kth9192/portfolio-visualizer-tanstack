# 02. designer 명세 — M-4 문서 메타·개발 도구

- 작성: designer / 2026-10-21 / 기준 커밋 `e2ea68b`
- 표시: (코드 확인) 소스를 읽음 / (추정) 코드로만 짐작 / (가설) 라이브러리·브라우저 동작 미확인 / (계산값)
- 근거: `docs/design/home.md` M-4(165행)·확인 사항 13(209행), `01-manager-brief.md`

## 1. 요약

1. 탭 제목 `TanStack Start Starter`를 서비스 이름 `Portfolio Visualizer`로 바꾸고, `<html lang>`을 `ko`로 바꾼다. 둘 다 `__root.tsx` 한 파일이다.
2. 확인 사항 13 판정: **설치된 `@tanstack/devtools-vite` 0.7.0의 소스상 프로덕션 빌드에서 자동 제거된다**(코드 확인). 다만 AST 파싱이 실패하면 조용히 제거를 건너뛰므로(코드 확인) 빌드 산출물 grep으로 최종 확인한다(가설 → 확인 절차 5절). 추천은 둘 다 적용(자동 제거 + `import.meta.env.DEV` 조건)이 아니라 **자동 제거에 맡김 + 빌드 확인**이다(3.3 참고).
3. `lang` 변경은 숫자·날짜 포맷에 영향이 없다. Intl 로케일을 코드가 직접 지정한다(코드 확인, 2.4).

## 2. 코드로 확인한 현재 상태

### 2.1 서비스 이름 근거 (코드 확인)

| 출처 | 내용 |
|---|---|
| `src/components/gnb.tsx` 60·167행 | 사이드바·모바일 헤더 로고 텍스트 `Portfolio Visualizer` |
| `src/routes/login.tsx` 43~45행 | 로그인 화면 브랜드 h1 `Portfolio<br />Visualizer` |
| `docs/product.md` | 이름 문자열 없음(grep `visualizer` 0건). 제품 정의만 있다 |

화면에 쓰는 이름은 `Portfolio Visualizer` 하나다. 한글 이름은 코드·문서 어디에도 없다.

### 2.2 라우트별 `head` (코드 확인)

`src/routes/**`에서 `head`를 쓰는 파일은 `__root.tsx` 하나뿐이다. `portfolio/$id.tsx` 53행의 `title`은 ApexCharts `yaxis.title`(`'누적 수익률 (%)'`)이라 문서 제목과 무관하다. 즉 모든 라우트가 루트 제목을 그대로 쓴다.

| 라우트 파일 | URL | 화면 h1(코드 확인) | `head` |
|---|---|---|---|
| `_authenticated/index.tsx` | `/` | `안녕하세요`/`{name}님, 안녕하세요`(`titleComponent.tsx` 17행). 사이드바 라벨 `Home`(`gnb.tsx` 21행) | 없음 |
| `_authenticated/backtesting/index.tsx` | `/backtesting` | `ETF 포트폴리오 백테스팅`(213행) | 없음 |
| `_authenticated/portfolio/index.tsx` | `/portfolio` | `내 포트폴리오`(22행). 사이드바 `포트폴리오` | 없음 |
| `_authenticated/portfolio/$id.tsx` | `/portfolio/$id` | `{portfolioData.name}`(249~251행, 클라이언트 `useGetPortfolio`로 받음) | 없음, `loader` 없음 |
| `_authenticated/market/index.tsx` | `/market` | `시장 분석`(38행). 사이드바 `시장분석` | 없음, `loader` 있음 |
| `login.tsx` | `/login` | `Portfolio Visualizer` | 없음 |

### 2.3 devtools 렌더 (코드 확인)

`__root.tsx` 2·3행 import, 58~68행 조건 없이 `<TanStackDevtools plugins=[{ render: <TanStackRouterDevtoolsPanel /> }] />` 렌더. `vite.config.ts` 16행 `devtools()` 플러그인에 옵션 없음.

### 2.4 `lang`과 Intl (코드 확인)

`lang` 속성은 `Intl`·`toLocaleString`에 전달되지 않는다. 브라우저는 `<html lang>`을 Intl 기본 로케일로 쓰지 않는다(가설 아님: 표준상 Intl 기본값은 브라우저 UI 로케일). 코드의 로케일 지정은 다음과 같다.

| 위치 | 로케일 | `lang` 영향 |
|---|---|---|
| `src/lib/utils.ts` 37행 `formatWithCommas` | `'ko-KR'` 고정 | 없음 |
| `src/lib/utils.ts` 42행 `twoDecimals` | `'en-US'` 고정 | 없음 |
| `src/components/home/portfolioPresetsModel.ts` 6행 | `'en-US'` 고정 | 없음 |
| `src/components/market/capSortedTable.tsx` 103행 `toLocaleString()` | **지정 없음**(실행 환경 로케일). 이전부터 그렇다 | `lang`과 무관. 변하지 않음 |
| `src/components/ui/calendar.tsx` 41·202행 | `locale?.code`(react-day-picker 옵션) | 없음 |

결론: `lang="ko"`로 바꿔도 차트 날짜·숫자 표기는 변하지 않는다. `capSortedTable.tsx` 103행은 `lang` 변경과 별개로 환경 로케일에 따라 달라지는 기존 문제다(추가 제안 7절).

## 3. 결정 지점

결정은 사용자 몫이다.

### 3.1 (a) 서비스 이름과 탭 제목 형식

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| a1 | 모든 라우트 `Portfolio Visualizer` 고정 | 단순 | 탭 여러 개일 때 구분 불가, 스크린리더가 페이지 이동을 제목으로 알 수 없음 |
| **a2(추천)** | 루트 기본값 `Portfolio Visualizer`, 라우트는 `<화면명> \| Portfolio Visualizer` | 탭·히스토리·스크린리더에서 화면 구분(WCAG 2.4.2 페이지 제목) | 라우트 파일 5개 수정 |
| a3 | 한글 이름 신설 | 한국어 사용자에게 자연스러움 | 근거 없는 새 이름. 로고·로그인 h1과 어긋남. 비추천 |

### 3.2 (b) 라우트별 head 범위

| 안 | 파일 | 비고 |
|---|---|---|
| b1 | `__root.tsx`만 | 모든 화면 탭 제목 동일 |
| b2 | 루트 + Home | 나머지는 기본값 |
| **b3(추천)** | 루트 + 5개 라우트 모두 | 아래 제목 표. `/portfolio/$id`는 정적 `포트폴리오 상세` |

`/portfolio/$id` 동적 제목(포트폴리오 이름)은 `loader`가 없고 데이터를 컴포넌트 훅으로 받아(코드 확인) `head`에서 이름을 알 수 없다. 동적 제목은 loader 추가나 서버 호출 변경이 필요한 로직 변경이라 이 작업에서 제외하고 7절에 제안만 한다.

b3 제목 확정안(a2 기준). 이름은 화면 h1과 사이드바 라벨 중 사용자가 화면에서 마주치는 표현을 따랐다.

| 파일 | `head` 추가 | 결과 제목 |
|---|---|---|
| `__root.tsx` | `title: 'Portfolio Visualizer'`(기본값) | `Portfolio Visualizer` (404 포함) |
| `_authenticated/index.tsx` | `{ title: '홈 \| Portfolio Visualizer' }` | `홈 \| Portfolio Visualizer` |
| `_authenticated/backtesting/index.tsx` | `백테스팅 \| Portfolio Visualizer` | 〃 |
| `_authenticated/portfolio/index.tsx` | `내 포트폴리오 \| Portfolio Visualizer` | 〃 |
| `_authenticated/portfolio/$id.tsx` | `포트폴리오 상세 \| Portfolio Visualizer` | 〃 |
| `_authenticated/market/index.tsx` | `시장 분석 \| Portfolio Visualizer` | 〃 |
| `login.tsx` | `로그인 \| Portfolio Visualizer` | 〃 |

형식은 `head: () => ({ meta: [{ title: '…' }] })`를 `createFileRoute(...)({ … })` 옵션에 추가한다. 자식 `title`이 루트 `title`을 덮어쓰는지는 라이브러리 동작이라 **(가설)**, 브라우저 `document.title`로 확인한다(검증 R2). 라벨 불일치(사이드바 `Home`·`시장분석` vs 제목 `홈`·`시장 분석`)는 제목이 h1 표기를 따르므로 의도적이다. 사이드바 라벨은 이 작업에서 바꾸지 않는다.

### 3.3 (c) devtools 처리

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| **c1(추천)** | 코드 변경 없음. 플러그인 자동 제거에 맡기고 빌드 산출물로 확인 | 코드 단순. 판정(4절)상 기본 동작 | 파싱 실패 시 조용히 건너뜀(그래서 빌드 확인 필수) |
| c2 | `{import.meta.env.DEV && <TanStackDevtools … />}` | 플러그인과 무관하게 보장 | 로직 분기가 늘고 JSX 형태가 바뀌어 플러그인의 제거 매칭(2절 아래 4.2)에 영향을 줄 수 있음(가설). 개발 도구 import는 번들에 남을 수 있음(추정) |
| c3 | 둘 다 | 이중 안전 | 위 단점을 모두 가짐 |

c1을 추천한다. 단 5절 검증 B2·B3에서 산출물에 devtools 문자열이 남으면 c2로 전환한다(그때 `__root.tsx`가 아래 변경에 추가된다).

## 4. 확인 사항 13 판정

판정: **프로덕션 빌드에서 자동 제거된다(소스 확인). 산출물 확인 전까지 (가설) 꼬리표를 남긴다.**

### 4.1 설치 버전 (코드 확인)

| 패키지 | 설치 | 확인 |
|---|---|---|
| `@tanstack/devtools-vite` | 0.7.0 | `node_modules/@tanstack/devtools-vite/package.json` 3행, `pnpm-lock.yaml` 2539행 |
| `@tanstack/react-devtools` | 0.10.5 | `node_modules/@tanstack/react-devtools/package.json` 3행, lock 2579행 |
| `@tanstack/react-router-devtools` | 1.167.0 | lock 2593행 |

`package.json`이 `"latest"`라 재설치하면 버전이 바뀔 수 있다. 판정은 위 버전 기준이다.

### 4.2 근거 소스

| 사실 | 위치 |
|---|---|
| 옵션 `removeDevtoolsOnBuild` 기본값 `true` | `node_modules/@tanstack/devtools-vite/src/plugin.ts` 58~61행(주석 `@default true`), 112행 `args?.removeDevtoolsOnBuild ?? true` |
| 제거 플러그인 `@tanstack/devtools:remove-devtools-on-build`는 `command !== 'serve'`(빌드)이거나 `mode === 'production'`일 때 적용, `enforce: 'pre'` | `plugin.ts` 309~320행 |
| 변환 대상: `node_modules`·`?raw` 제외, 코드에 devtools 패키지명 포함된 파일 | `plugin.ts` 322~326행, 패키지 목록 `src/devtools-packages.ts` 1~9행(`@tanstack/react-devtools` 포함) |
| 제거 방식: devtools 패키지 import, 그 컴포넌트 JSX 요소를 삭제하고, `plugins`의 `render` 참조 컴포넌트(`TanStackRouterDevtoolsPanel`)의 import도 미참조로 삭제 | `src/remove-devtools.ts` 76~162행(Pass 1~3) |
| **실패 시 조용히 건너뜀**: 파싱 오류·예외면 `return`(변환 없음) | `remove-devtools.ts` 84행(`errors.length > 0`), 185행 부근 `catch (e) { return }` |
| 개발 서버(`serve`, mode development)에서는 적용 안 됨 | `plugin.ts` 316행 조건 |

현재 `__root.tsx`의 형태(`<TanStackDevtools plugins={[{ name, render: <TanStackRouterDevtoolsPanel /> }]} />`)는 `getPluginReferences`가 처리하는 `render: <JSX />` 형태다(`remove-devtools.ts` 29~36행 주석 `handle <ReactRouterPanel />`). 따라서 소스상 제거 대상이다(코드 확인).

남는 불확실성: (가설) ① 이 프로젝트의 tanstackStart·rolldown 빌드에서 `__root.tsx`가 실제로 이 플러그인을 거치는지, ② SSR 빌드 산출물에도 반영되는지. 5절 B2·B3으로 확인한다.

## 5. 변경 내용 표

| # | 파일 | 위치 | 전 | 후 |
|---|---|---|---|---|
| 1 | `src/routes/__root.tsx` | 31행 | `title: 'TanStack Start Starter',` | `title: 'Portfolio Visualizer',` |
| 2 | `src/routes/__root.tsx` | 48행 | `<html lang="en">` | `<html lang="ko">` |
| 3 | `src/routes/__root.tsx` | 58~68행 | 조건 없는 `TanStackDevtools` | **변경 없음**(c1). c2로 전환 시에만 DEV 조건 |
| 4 | `src/routes/_authenticated/index.tsx` | 9~11행 | `{ component: Home }` | `head: () => ({ meta: [{ title: '홈 \| Portfolio Visualizer' }] }),` 추가 |
| 5 | `src/routes/_authenticated/backtesting/index.tsx` | 27~30행 | `validateSearch`, `component` | `head` 추가 `백테스팅 \| Portfolio Visualizer` |
| 6 | `src/routes/_authenticated/portfolio/index.tsx` | 8행~ | `loader`, `component` | `head` 추가 `내 포트폴리오 \| Portfolio Visualizer` |
| 7 | `src/routes/_authenticated/portfolio/$id.tsx` | 118~120행 | `{ component }` | `head` 추가 `포트폴리오 상세 \| Portfolio Visualizer` |
| 8 | `src/routes/_authenticated/market/index.tsx` | 14행~ | `loader`, `component` | `head` 추가 `시장 분석 \| Portfolio Visualizer` |
| 9 | `src/routes/login.tsx` | 8~10행 | `{ component }` | `head` 추가 `로그인 \| Portfolio Visualizer` |

문구의 `\|`는 마크다운 표 이스케이프이고 실제 코드는 `|`(공백 포함) 한 글자다. (b1·b2를 고르면 4~9번을 해당 안에 맞게 줄인다.)

`vite.config.ts`·`package.json`은 바꾸지 않는다(nitro 불가 제약 준수).

## 6. 검증 체크리스트

판정은 (c)를 그대로 만족하면 통과. 추천안(a2·b3·c1) 기준이며 다른 안은 해당 행을 바꿔 읽는다. 명령은 이 저장소 `package.json` 스크립트로 확인했다(`build`=`vite build`, `preview`=`vite preview`, `dev`=`vite dev --turbo`, 포트 3000 고정 `strictPort`). 실행은 구현자가 한다.

### 6.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| T1 | 루트 기본 제목 변경 | grep `TanStack Start Starter` in `src/` | 0건. `__root.tsx`에 `title: 'Portfolio Visualizer'` 1건 |
| T2 | lang 변경 | grep `lang=` in `src/routes/__root.tsx` | `<html lang="ko">` 1건, `lang="en"` 0건 |
| T3 | 6개 라우트 제목 | grep `title: '` in `src/routes`(`$id.tsx`의 `title: {` 제외) | 3.2 표의 문자열이 정확히 각 1건. 파일 6개 |
| R1 | 제목 반영(dev) | `pnpm dev` → 각 URL에서 콘솔 `document.title` | `/` `홈 \| Portfolio Visualizer`, `/backtesting` `백테스팅 \| …`, `/portfolio` `내 포트폴리오 \| …`, `/portfolio/<id>` `포트폴리오 상세 \| …`, `/market` `시장 분석 \| …`, `/login` `로그인 \| …`, 없는 경로 `Portfolio Visualizer` |
| R2 | 자식이 루트를 덮어씀(가설 확인) | R1 결과, 그리고 `<head>` 안 `<title>` 개수 | `<title>`이 정확히 1개. 값이 라우트 제목(루트 값 아님). 위반 시 중복 `<title>`이면 멈추고 보고 |
| R3 | 클라이언트 이동 후 갱신 | 사이드바로 `/` → `/portfolio` → `/market` 이동 후 `document.title` | 이동할 때마다 해당 라우트 제목으로 바뀜(새로고침 없이) |
| R4 | lang(dev·프로덕션) | 콘솔 `document.documentElement.lang`, 프로덕션은 `curl -s http://localhost:4173/login \| grep -o '<html[^>]*>'`(포트는 미리보기 출력 기준) | `ko`, `<html lang="ko"` 포함(SSR HTML에도 반영) |
| R5 | 포맷 불변(2.4) | Home·시장 분석·백테스팅 결과의 숫자·날짜를 변경 전 스크린샷과 비교 | 같음 |
| B1 | 프로덕션 빌드 성공 | `pnpm build` | 종료 코드 0. 실패하면 5절 아닌 7.2 멈춤 조건 적용 |
| B2 | 빌드 산출물에서 devtools 제거 | `pnpm build` 후 산출물 위치(`dist/`, `.output/` 등 `.gitignore`에 있는 폴더)에서 `grep -rIl "TanStackDevtools\|tanstack-devtools\|TanStackRouterDevtoolsPanel\|react-router-devtools" <산출물 폴더>` | 0건. 있으면 어떤 파일인지 보고하고 c2로 전환 검토(소스 한계 4.2 마지막 문단) |
| B3 | 미리보기에서 DOM 없음 | `pnpm preview` → 브라우저에서 `/login`과 로그인 후 `/` | 우하단 TanStack 플로팅 버튼 없음. 콘솔 `document.querySelector('[data-testid="tanstack_devtools"], [class*="tsd-"], [id*="tanstack"]')` 결과 `null`. (셀렉터는 라이브러리 내부 값이라 **(가설)**. 못 찾으면 화면에서 버튼 부재와 B2 grep을 근거로 한다) |
| B4 | dev에서는 devtools 유지 | `pnpm dev`에서 `/` | 우하단 devtools 버튼이 보임(개발 편의 유지) |
| B5 | `lang` 접근성 | 접근성 트리 또는 Chrome 번역 제안 | 한국어 문서로 인식. 영어 번역 제안 없음(번역 제안은 환경 의존이라 보조 확인) |

### 6.2 회귀·공통 (G)

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | 화면 UI 불변 | `git diff -U0` 각 라우트 파일 | 라우트 파일에서 `head` 한 항목 추가 외 hunk 없음. 컴포넌트·JSX 변경 0 |
| G2 | `vite.config.ts`·`package.json`·lock 불변 | `git diff --stat -- vite.config.ts package.json pnpm-lock.yaml` | 0. `nitro` grep 0건 |
| G3 | 비대상 파일 불변 | `git diff --stat` | `src/components/`, `src/lib/`, `src/styles.css`, `src/interface/` 0 |
| G4 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G5 | 타입·린트·테스트 | `pnpm check` | 종료 코드 0 |
| G6 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `__root.tsx`와 6개 라우트 파일 중 선택한 범위(b3면 7개 파일), 그 외 없음(문서 `docs/design-review/m-4/*`·`docs/design/home.md` 제외) |
| G7 | `routeTree.gen.ts` | `git status` | 변경이 있으면 자동 생성 결과인지 확인. head 추가만으로는 바뀌지 않아야 함(추정). 바뀌면 보고 |
| G8 | 기준 커밋 | `git log -1 --format=%h` (작업 시작 전) | `e2ea68b` |
| G9 | `console.*` 미추가 | grep `console\.` in 변경 파일 | 신규 0건 |
| G10 | 404 화면 불변 | 없는 URL | 404 화면 그대로, 제목 `Portfolio Visualizer` |

## 7. 작업 단위와 멈춤 조건

### 7.1 파일 단위 작업 (서로 다른 파일, 충돌 없음)

| 작업 | 파일 | 내용 |
|---|---|---|
| W1 | `src/routes/__root.tsx` | 변경 #1·#2 |
| W2 | `src/routes/_authenticated/index.tsx` | #4 |
| W3 | `src/routes/_authenticated/backtesting/index.tsx` | #5 |
| W4 | `src/routes/_authenticated/portfolio/index.tsx` | #6 |
| W5 | `src/routes/_authenticated/portfolio/$id.tsx` | #7 (`yaxis.title` 53행은 건드리지 않는다) |
| W6 | `src/routes/_authenticated/market/index.tsx` | #8 |
| W7 | `src/routes/login.tsx` | #9 |
| W8(검증) | 코드 변경 없음 | 6.1 B1~B5 실행 결과를 보고에 첨부 |

W1~W7은 한 구현자가 묶어 처리해도 된다. 문서 갱신은 8절.

### 7.2 멈춤 조건

- `pnpm build`가 이 환경에서 실패하거나 산출물 위치를 찾지 못하면 B1~B3을 건너뛰지 말고 멈추고 보고한다. (원인이 M-4 변경이 아닌 기존 문제인지 `git stash` 없이 변경 전 커밋 기준 빌드와 구분해 보고한다.)
- R2에서 `<title>`이 2개 이상이거나 루트 값이 남으면 멈추고 보고한다.
- B2에서 devtools 문자열이 남으면 c2로 임의 전환하지 말고 파일·문자열을 보고한 뒤 사용자 결정을 받는다.
- `pnpm check`나 `design-check`가 이번 변경과 무관하게 이미 실패하면 변경 전후 결과를 비교해 보고한다.

## 8. 확인 필요 사항(디자이너가 결정 못 함)

1. 결정 지점 (a)(b)(c)의 선택(추천 a2·b3·c1).
2. `/portfolio/$id` 동적 제목(포트폴리오 이름)을 원하면 `loader` 추가 같은 데이터 흐름 변경이라 별도 작업이다.
3. 외부 서비스 이름을 한글로 병기할지(a3).

## 9. 추가 제안 (범위 밖)

- `capSortedTable.tsx` 103행 `toLocaleString()`은 로케일 미지정이라 실행 환경에 따라 숫자 구분이 달라질 수 있다. `formatUsd` 등 공용 포매터 사용을 검토(데이터·표시 로직, 낮음).
- 사이드바 라벨(`Home`, `시장분석`)과 화면 h1(`시장 분석`)의 표기가 다르다. 통일 여부는 별도 결정.
- `meta`에 `description`(검색·공유 미리보기) 추가는 이번 요구 밖이다.

## 10. home.md 갱신 문장

M-4(165~172행)와 확인 사항 13은 구현 후 아래로 바꾼다(구현 완료·검증 통과 뒤에만).

| 위치 | 전 | 후(안) |
|---|---|---|
| M-4 문제 줄(168행) 끝 | `…확인 사항 13.` | `…확인 사항 13(해결).` |
| M-4 개선안(169행) | `title Portfolio Visualizer(필요하면 라우트별 head에 …), lang="ko". 개발 도구는 import.meta.env.DEV일 때만 렌더하는 방식을 제안.` | `(해결: decisions.md 2026-10-21 M-4) 루트 title Portfolio Visualizer, 라우트별 <화면명> \| Portfolio Visualizer, lang="ko". 개발 도구는 코드를 바꾸지 않고 devtools-vite의 빌드 시 자동 제거에 맡긴다.` |
| 188행 표 G | `title, lang="ko", 개발 도구 DEV 한정` | `title, lang="ko"(해결). 개발 도구는 빌드 시 자동 제거` |
| 확인 사항 13(209행) | `13. TanStackDevtools가 프로덕션 빌드에서 자동 제외되는지(미확인).` | `13. (해결: decisions.md 2026-10-21 M-4) @tanstack/devtools-vite 0.7.0의 removeDevtoolsOnBuild(기본 true)가 빌드에서 devtools를 제거한다. 산출물 grep으로 확인했다.` (B2·B3 통과 후 적을 것. 실패하면 c2 결정으로 바꿔 적는다) |

`decisions.md`에는 (a)(b)(c) 결정과 근거(4.2, 버전 0.7.0)를 한 항목으로 추가한다. 이 문서 기준으로는 수정하지 않는다.
