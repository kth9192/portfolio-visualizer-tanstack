# 완료 이력

> **과거의 선택과 관측을 찾는 문서다. 현재 상태의 정본은 아니다.** 현행 제약은 `research.md`, 실제 값은 코드.
>
> 무엇을 바꿨는지는 커밋이 정본이다. 여기는 **검증 결과 · 외부 관측 · 기각된 안과 이유 · 여러 커밋에 걸친 경위**만 둔다. 본문의 「현재」·「잔여」는 그때의 기록이다.

| 시기 | 기록 |
|---|---|
| 2026-05~06 | [Next.js → TanStack Start 이관](#migration) |
| 2026-05-30~06-05 | [Revolut 디자인 시스템 적용](#design) |
| 2026-06-05~07 | [lib 리팩터링 착수분](#lib) |
| 2026-10-19 | [문서 체계 개편](#docs) |
| 2026-10-19 | [디자인 규칙 기계화](#design-check) |

<a id="migration"></a>

## Next.js → TanStack Start 이관 (2026-05~06)

- 원본은 Next.js 프로젝트. API 라우트는 `createServerFn`으로, RSC 데이터 주입은 loader + `ensureQueryData`로 옮겼다.
- 인증 404 경위는 `rules.md` R2.
- `next/dynamic` 잔재(`bubbleChart.tsx`)는 `lazy`로 교체(`c2bccba`). Zustand 이관은 미착수 — 현재 `package.json`에 없다.

<a id="design"></a>

## Revolut 디자인 시스템 적용 (2026-05-30 ~ 06-05)

전 화면(레이아웃·home·backtesting·market·portfolio·차트)의 하드코딩 회색을 semantic token으로 바꾸고 shadow를 걷었다. 결과 규칙은 `research.md` 「스타일 시스템」.

- **서체 경위**: Fraunces → Inter(1차, Pretendard `@font-face` 제거) → **Pretendard 전면 복귀**(06-05, 로컬 woff2 4종). 차트 `fontFamily`와 인라인 툴팁 3곳도 같이 바꿨다.
- **Revolut 원본과 다르게 간 것**: 서체(Aeonik Pro/Inter 대신 Pretendard), 의미색(green/red/blue)은 토큰화하지 않고 유지.
- **드리프트 정정**: 05-30 기록의 Button `default h-9`는 오기였다 — 실제로는 `default h-12 / lg h-14 / sm h-9`. 이 사례가 `rules.md` R1이다.
- 반응형 패딩 `p-4 md:p-6 lg:p-8`, 콘텐츠 폭 `max-w-[1200px]`.

<a id="lib"></a>

## lib 리팩터링 착수분 (2026-06-05 ~ 07)

- 끝낸 것: `lib/utils copy.ts`(복사본) 삭제, 빈 파일 `usePostPortfoiloSave` 삭제, `useDeleteProtfolio` → `useDeletePortfolio`, 저장 훅 중복 제거.
- `getPerETFMonthlyReturns`의 월 키 인덱싱 버그를 고쳤지만, 그 함수는 호출처가 없다(실사용은 `riskBubbleCard.tsx`의 로컬 사본). 남은 범위는 `plan.md`.

<a id="docs"></a>

## 문서 체계 개편 (2026-10-19)

snipcut 저장소의 문서 체계를 가져왔다. 기준은 「저장소에서 다시 만들어낼 수 있는가」.

- `.claude/docs/` → `docs/`로 이동. 에이전트 설정과 프로젝트 문서를 분리했다.
- **`task.md` 폐지** — plan의 「열린 작업」 표가 진행 상태를 맡는다. 한 작업이 plan·task 두 곳에 걸치는 것을 없앴다.
- **`DESIGN.md`(Revolut 원본 분석 636줄) 삭제** — 외부 자료라 다시 구할 수 있고, 구현 서체도 아니었다. 이 프로젝트가 고른 것만 research 「스타일 시스템」으로 옮겼다.
- **`product.md` 신설** — AGENT.md의 개요·플로우와 plan의 확장 방향을 모았다.
- research의 폴더 트리·함수·DTO·Query key 목록, AGENT.md의 기술 스택 목록은 삭제(코드·`package.json`이 정본).
- plan 게이트를 「`src/**` 수정이면 무조건」에서 **위험 기준**으로 바꿨다.
- **기각**: rules를 snipcut처럼 `rules/*.md`로 나누는 것 — R항목이 3개뿐이라 YAGNI. snipcut의 페어 방식(구현 코드는 사용자가 침)도 이번에는 넣지 않았다 — 사용자가 직접 정할 사항으로 남겼다.
- 개편 중 코드 읽기로 계산 결함 2건(변동성 `√252`, 정수 연도 CAGR)을 새로 찾아 plan 「계산 버그」에 넣었다.

<a id="design-check"></a>

## 디자인 규칙 기계화 (2026-10-19)

- 기존 위반 처리 방식은 사용자가 **「지금 전부 정리」**로 정했다. 기각된 안: 파일별 개수 기준선 고정(ratchet), 편집한 파일만 검사(snipcut `--post-edit` 방식).
- 정리 중 판단: 툴팁 `bg-black`류는 `ui/tooltip.tsx` 기본값(`bg-foreground`)과 중복이라 덮어쓰기를 지웠다. Google 버튼은 dark 섹션 안이라 `bg-foreground text-background`로 기존 흰 버튼 모양을 유지했다.
- 호출처가 없던 `rangeCalendar.tsx`(존재하지 않는 `pbaa-*` 토큰 사용, Next 시절 잔재)·`integrations/better-auth/header-user.tsx`(템플릿 잔재)는 토큰화 대신 삭제했다.
- **화면 확인**: `/login`(Google 버튼 흰 배경·검은 글자·shadow 없음)과 404 페이지(foreground·muted-foreground)를 dev 서버에서 computed style로 확인. 인증 뒤 화면(툴팁·토스트·스피너·GNB·셀렉트)은 게스트 계정을 원격 DB에 만들게 되어 **확인하지 않았다** — 클래스 치환만 했다.
