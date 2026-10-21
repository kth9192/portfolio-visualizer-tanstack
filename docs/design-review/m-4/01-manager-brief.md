# 01. 매니저 브리프 — M-4 문서 메타·개발 도구

- 작성: manager / 2026-10-21
- 진행 방식: 앞선 작업과 같다. 기획 단계를 생략하고 designer를 새로 부른다. 범위가 작아 명세도 짧게 요구한다. 사용자가 정한 순서는 M-3 → M-4 → L-1이다.
- 기준 커밋: `e2ea68b`(M-3 종료. 그 전에 사용자 지시로 저장 소유자 수정 61d42b0이 따로 들어갔다)
- designer agent ID: `a3ca959e719acd38d` (2026-10-21 새로 호출). 재요청은 이 ID로 SendMessage한다.

## 목표

브라우저 탭과 스크린리더가 이 서비스를 올바른 이름과 언어로 인식하게 한다. 개발 도구가 사용자에게 노출되지 않게 한다.

## 범위

- 포함: `src/routes/__root.tsx`
  - 탭 제목
  - `<html lang>`
  - `TanStackDevtools`를 렌더하는 조건
- 결정 지점
  - 라우트별 `head` 제목을 줄지
  - 다른 라우트(`/backtesting`, `/portfolio`, `/portfolio/$id`, `/market`, `/login`)의 탭 제목을 함께 정할지
- 확인 사항 13: 프로덕션 빌드에서 devtools가 자동으로 빠지는지. 외부 라이브러리 동작이므로 패키지 소스, 문서, 빌드 결과로 확인한다.

## 코드로 확인한 현재 상태

매니저가 2026-10-21에 코드를 읽어 확인했다. 브라우저와 빌드는 보지 않았다.

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | 탭 제목 | `TanStack Start Starter` | 같다(`__root.tsx` 31행, `head().meta`의 `title`) | 일치 |
| 2 | 라우트별 제목 | (언급 없음) | 라우트 파일에 `head`가 없다. `portfolio/$id.tsx` 53행의 `title:`은 grep에 걸린 것인데, 문맥상 차트 옵션일 가능성이 있다(*추정*, designer가 확인한다) | 참고 |
| 3 | `lang` | `en` | 같다(48행) | 일치 |
| 4 | devtools 렌더 | 조건 없이 렌더한다 | 같다(58~68행). `TanStackDevtools`와 `TanStackRouterDevtoolsPanel` 플러그인이다 | 일치 |
| 5 | devtools 빌드 처리 | 자동 제외 여부 미확인 | `vite.config.ts` 2·16행에서 `@tanstack/devtools-vite`의 `devtools()` 플러그인을 쓴다. 이 플러그인이 빌드할 때 devtools 코드를 제거하는지는 **미확인**이다. 패키지 버전은 `package.json`에서 모두 `"latest"`다(35·38·67행). 그래서 실제 설치 버전은 `node_modules`나 lockfile에서 확인해야 한다 | **차이 A (확인 사항 13)** |

## designer 위임 메시지 (요지)

- 결정 지점
  - (a) 서비스 이름과 탭 제목 형식
  - (b) 라우트별 제목 범위
  - (c) devtools 처리: 플러그인 자동 제거에 맡길지, 코드에서 `import.meta.env.DEV` 조건을 걸지, 둘 다 할지
- 확인 사항 13은 `node_modules`의 `@tanstack/devtools-vite` 소스와 문서를 근거로 판정하고, 빌드로 확인하는 방법을 적는다.
- 산출물: `02-designer.md`. 짧은 명세, 체크리스트(+G), 파일 단위 작업 목록을 담는다.
