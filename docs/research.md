# 기술 기준과 확인된 제약

> 제품 방향은 [product.md](product.md), 활성 작업은 [plan.md](plan.md), 재발 방지 기록은 [rules.md](rules.md). 이 문서는 **변경할 때 알아야 할 기술적 근거와 프로젝트 고유의 제약**을 기록한다. 실제 값은 코드가 정본이다.
>
> **코드 대조: 2026-10-19** (문서 체계 개편 시). 날짜가 붙은 외부 관측은 당시 버전의 결과다 — 의존성을 바꿀 때 다시 확인한다.

## 필요한 근거 찾기

| 바꾸려는 것 | 읽을 절 |
|---|---|
| `vite.config.ts`·서버 엔트리·플러그인 | 개발 환경 |
| 훅·문서 검토 게이트 | 개발 환경 → 문서 검토 게이트 |
| SSR 데이터·Query 캐시·서버 함수 | TanStack Start 경계 |
| AI 분석·Gemini 모델·프롬프트 | AI 분석 |
| 로그인·게스트·세션 | 인증 |
| 수익률·CAGR·MDD·변동성·리밸런싱 | 계산 정의 |
| 테이블·nullable 컬럼 | DB |
| 색·서체·컴포넌트 크기·차트 스타일 | 스타일 시스템 |

파일 트리·라우트·함수·DTO·Query key 목록은 복제하지 않는다. `src/routes/`, `src/lib/server/`, `src/interface/`, `prisma/schema.prisma`를 직접 본다.

## 개발 환경

- **`server.entry`는 `srcDirectory`(`src/`) 기준 상대경로다.** `./src/entry-server.ts`로 쓰면 `src/src/...`를 찾아 실패하고, Better Auth 인터셉트가 없는 기본 엔트리로 떨어져 `POST /api/auth/sign-in/social`이 404가 된다. 현재 값 `./entry-server.ts`.
- **`nitro/vite` 플러그인은 빌드(`command === 'build'`)에서만 켠다.** dev에서 켜면 `src/entry-server.ts`를 자동 감지해 "ssr" 환경을 만들고 TanStack Start dev 미들웨어 설치를 건너뛴다(관측 당시 TanStack Start v1.168.10은 srvx를 썼다). 빌드에서 빼면 `dist/client`·`dist/server`(Node 서버)만 나와 Vercel이 SSR을 실행하지 못한다 — Vite 프리셋은 "No Output Directory named dist"로 실패했다(2026-11-04).
- **배포는 Vercel, nitro `vercel` 프리셋.** Vercel 빌드 환경을 nitro가 감지해 `.vercel/output`(Build Output API)을 만든다. 로컬 재현은 `NITRO_PRESET=vercel pnpm build`. 이 저장소는 Next.js에서 옮겨 왔고, 재배포 때 "Vulnerable version of Next.js" 경고가 떴다. 코드에 `next`는 없으므로 *가설*: Vercel 프로젝트의 Framework Preset이 Next.js로 남아 있었다. Preset은 `Other`로 둔다.
- 환경 변수 이름은 `.env.local`이 정본(값은 커밋하지 않음). `DATABASE_URL`(앱)과 `DIRECT_URL`(마이그레이션용)이 분리돼 있다.
- **Supabase 직결 호스트 `db.<ref>.supabase.co`는 IPv6 주소(AAAA)만 있다.** IPv6가 없는 네트워크에서는 `ENOTFOUND`로 붙지 못한다(2026-11-06, 포맷 후 로컬). 그때는 두 값 모두 Session pooler(`aws-0-ap-northeast-2.pooler.supabase.com:5432`, 사용자 `postgres.<ref>`)로 둔다 — 같은 날 읽기 쿼리·앱 화면(게스트 로그인·저장·AI 분석)으로 확인했다.
- **앱 `DATABASE_URL`은 Transaction pooler(같은 호스트 `:6543`), `DIRECT_URL`은 Session pooler(`:5432`)다**(2026-11-20, 운영·로컬 모두). 세션 모드는 클라이언트 연결마다 DB 연결을 붙잡고 한도가 15개라, 운영에서 화면 하나의 동시 요청만으로 `EMAXCONNSESSION`이 났고 유휴 연결이 몇 분간 풀리지 않았다(멈춘 Vercel 인스턴스가 유휴 연결을 못 닫는 것으로 본다 — *가설*). 트랜잭션 모드에서도 node-pg(`@prisma/adapter-pg`)는 저장·분석·후속 질문·조건부 UPDATE가 그대로 돈다. 마이그레이션(Prisma CLI)은 세션 모드 `DIRECT_URL`을 쓴다. 경위는 `done.md` 「[운영 DB 연결 고갈](done.md#db-pool)」.
- Prisma CLI는 `prisma.config.ts`가 `.env.local`을 직접 로드하고 `DIRECT_URL`(없으면 `DATABASE_URL`)로 붙는다. `db:*` 스크립트의 `dotenv -e .env.local` 래퍼는 이와 중복이다.
- 시드 스크립트는 없다 — 템플릿 잔재(`todo` 모델 참조)라 2026-10-19 삭제했다.
- **라우트 컴포넌트 테스트는 `Component.preload()`를 `beforeAll`(제한 30초)에서 부른다.** 라우터 플러그인이 컴포넌트를 지연 로딩으로 바꿔 첫 로딩이 모듈 트리 전체를 불러온다. 부하가 걸리면 vitest 기본 hook 제한 10초를 넘겨 첫 테스트가 간헐적으로 실패했다(2026-10-29, vitest 3개 동시 실행으로 매번 재현).
- **의존성은 버전을 고정하고 주기적으로 `pnpm audit --prod`로 본다.** 2026-11-11 점검에서 5~6월에 고정한 TanStack Start 1.168.22·seroval 1.5.4·better-auth 1.6.10·zod 4.4.3에 7~10월 공개된 critical/high가 있었다(서버 함수 응답 XSS, 서버 함수 요청 역직렬화). TanStack Start 1.169.5·Router 1.170.46, better-auth 1.7.19, zod 4.6.7로 올려 해당 공지가 audit에서 사라졌다. 남은 high/critical은 개발·빌드 도구(`shadcn` CLI·router-plugin·vite·prisma CLI·vitest)와 `@google/genai`가 딸고 오는 MCP SDK·ws다 — MCP SDK는 빌드 결과(`.output/server`)에 들어가지 않았고, Gemini Live(웹소켓)는 쓰지 않는다. `shadcn`은 `styles.css`의 `@import "shadcn/tailwind.css"`(빌드 때만 읽음) 때문에 남기되 `devDependencies`로 옮겼다.
- **TanStack Start 1.169부터 서버 함수 입력 검증은 `.validator()`다**(`.inputValidator()`는 타입에서 사라짐, 2026-11-11 `start-client-core` 1.170.39 타입 확인).
- **pnpm 12는 하루 안에 배포된 패키지를 막는다**(`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`, 2026-11-11 관측 — 설정 파일에 값이 없어 기본값으로 본다 — *가설*). 최신판을 명시해 설치하면 `pnpm-workspace.yaml`에 `minimumReleaseAgeExclude`가 자동으로 붙으니, 예외를 남기지 말고 하루 지난 버전을 고른다.
- **`nitro`는 `nitro-nightly`의 정확한 버전으로 고정한다.** `@latest`였을 때 설치할 때마다 그날 nightly가 들어왔다(2026-11-11 6월판 → 11-10판). 올릴 때는 빌드(`NITRO_PRESET=vercel pnpm build`)로 확인한다.
- **Codex 위임(codex-cli 0.167.1, 2026-11-18 관측)**: `codex exec --full-auto`는 없는 옵션이라 실패한다 — 쓰기는 `--sandbox workspace-write`. 샌드박스 셸(PowerShell)에서 `node`·`pnpm`은 PATH에 있어도 찾지 못했고, `C:
vm4w
odejs
ode.exe` 전체 경로는 「액세스 거부」였다. 파일 쓰기(UTF-8, BOM 없음)는 됐다. 표준 입력이 열려 있으면 「Reading additional input from stdin...」에서 끝없이 멈춘다 — 에이전트 Bash에서 부를 때는 `< /dev/null`을 붙인다. 그래서 Codex는 코드만 쓰고 검증은 Claude가 한다(`AGENTS.md` 「작업 분담」). 규칙 파일은 `AGENTS.md` 하나다 — Codex가 이 이름을 자동으로 읽고, Claude는 `.claude/CLAUDE.md`의 `@AGENTS.md`로 불러온다(2026-11-18 `AGENT.md`에서 이름을 바꿔 통일). 샌드박스를 끄는 옵션(`--dangerously-bypass-approvals-and-sandbox`)은 쓰지 않는다 — 명령 제한이 사라진다.
- **`pnpm check`** = `tsc --noEmit` → `eslint .` → `design-check --all` → `vitest run --passWithNoTests`. 원래 `check`였던 prettier 검사는 `format:check`로 옮겼다(2026-10-19 기준 129개 파일이 미포맷이라 실패한다).

### 문서 검토 게이트

- `scripts/doc-review-check.mjs`는 snipcut `scripts/doc-review-kit`에서 가져온 사본이다(2026-10-19). 정본은 snipcut 루트본이라 **게이트 로직을 고치면 양쪽에 반영**해야 한다. 이 저장소에서 다른 것은 `CHECKS` 배열(`design-check.mjs` 등록)과, 정본에만 있는 Stop의 같은 막힘 두 번째 통과(`repeatedBlock`, 2026-09-25)다 — 후자는 가져오지 않았다. 2026-11-23에 더한 `--record` 모드·files 불일치 메시지(빠짐·남음 표시)는 같은 날 snipcut 루트본·kit본·게이트 테스트에도 반영했다.
- `--record`를 더한 이유: 2026-11-06~23 세션 기록에서 검토 한 번이 `--snapshot` → review.json 작성 → `--verify`로 보통 3~5회 호출이었고, verify 실패 7회 중 6회가 fingerprint·files를 옮겨 적는 단계에서 났다(나머지 1회는 명령 시간 초과). `--record`는 fingerprint를 기록 시점 snapshot으로 채우므로 "검토한 그 내용"의 증명은 그만큼 약해진다 — files 목록 대조는 그대로다.
- 기준 커밋은 `.doc-review/baseline.json`(최초 `--start`), 이후는 마지막 receipt의 HEAD. 변경 목록은 그 커밋 대비 staged·unstaged·미추적을 합친다.
- **한계**: 편집 훅(`Edit|Write`)을 거치지 않은 셸 편집은 게이트를 세우지 않고 알림만 남긴다. 내용의 진위는 보증하지 않는다 — 기록이 현재 파일 해시와 맞는지만 본다.

- `pnpm db:generate`로 Prisma 클라이언트를 다시 만들면 **실행 중인 개발 서버를 재시작해야 한다.** 재시작 전에는 서버가 옛 클라이언트를 들고 있어 새 모델이 `undefined`다(2026-11-03 `prisma.portfolio_ai_analyses.findUnique`에서 `Cannot read properties of undefined` 관측). 이 저장소에는 마이그레이션 폴더가 없다 — 스키마 변경은 `prisma migrate diff`로 SQL을 만들어 Supabase SQL 편집기에서 실행했다(2026-11-03).

## TanStack Start 경계

- 계층: `routes → hooks/query → server/functions(createServerFn, 얇은 어댑터) → server/*.server.ts(서비스) → prisma`. 서버 전용 파일은 `*.server.ts` 접미사로 구분한다.
- **QueryClient는 서버에서 요청마다 새로 만든다**(`queryProvider.tsx` `getQueryClient`, `__root.tsx` shellComponent에서 호출). 서버·클라이언트가 캐시를 공유하지 않으므로 SSR 프리페치는 loader의 `ensureQueryData`로 하고, 클라이언트 `useQuery`에 `staleTime`을 줘 즉시 재요청을 막는다. 현재 모든 쿼리가 **5분**(`1000 * 60 * 5`)이다.
- **라우터는 검색 인자를 JSON으로 읽는다**(2026-11-20 관측): 손으로 친 `?contribution=500`은 숫자 500으로 오고 `validateSearch`가 `z.string()`이면 화면이 500 오류로 깨진다. 숫자일 수 있는 인자는 `z.union([z.string(), z.number()])`로 받는다. 앱이 `Link`로 만든 문자열 값은 따옴표로 감싸져 문자열로 온다.
- **react-hook-form `handleSubmit` 안에서 `formState.isValid`를 다시 보지 않는다**(2026-11-20): 비중 링크로 연 백테스트 폼에서 스키마는 통과했는데 `isValid`가 아직 갱신되지 않아 저장이 「유효하지 않습니다」로 막혔다. `handleSubmit`이 이미 스키마 통과를 보장한다.
- `createServerFn` 핸들러는 서비스 오류를 잡지 않고 그대로 전파한다. 서비스는 실패를 로그 후 다시 던지고, 「없음」(없는 포트폴리오, uuid가 아닌 id)만 `null`로 돌려준다(2026-10-21). 화면은 쿼리 오류 상태로 받는다. loader의 프리페치는 실패를 삼켜 라우트 오류 화면으로 보내지 않는다(예: `/portfolio`). 실제 DB 장애에서 던지는 경로는 브라우저로 재현하지 않았다.
- **보안 헤더는 `entry-server.ts`가 서버 응답마다 붙인다**(2026-11-11, `src/lib/securityHeaders.ts`) — 로컬 dev에서도 확인할 수 있어 `vercel.json` 대신 골랐다. CSP는 `frame-ancestors`·`base-uri`·`object-src`·`form-action`만 두고 스크립트 출처는 제한하지 않는다: SSR이 인라인 스크립트를 넣어 nonce 없이 `script-src`를 걸면 화면이 깨진다. 확인(로컬): `/login`·`/api/auth/get-session`·307 리다이렉트에 헤더가 붙고, 시장·ETF 상세 화면이 콘솔 오류 없이 그려진다. 운영(2026-11-11 첫 배포, `curl`): 페이지·`/api/auth`·307 응답에 다섯 헤더가 모두 붙고, Vercel이 `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`를 붙인다. 정적 파일(`/assets/*.js`)은 함수를 거치지 않아 HSTS만 붙는다.

## AI 분석

- 포트폴리오 상세의 「AI 분석」은 버튼을 눌렀을 때만 Gemini를 부른다(사용자 결정 2026-11-03). 서버 함수 `analyzePortfolioFn`이 글 조각 `ReadableStream<string>`을 돌려주고, 서버가 끝까지 받으면 `portfolio_ai_analyses`(포트폴리오당 1건, `portfolio_id` unique, 포트폴리오 삭제 시 cascade)에 저장한다. **분석은 포트폴리오당 한 번이다**(사용자 결정 2026-11-09, 호출 남용 방지) — 「다시 분석」은 없고, 수정해서 분석이 지워져야 다시 받는다. 시작할 때 빈 `content` 행으로 자리를 잡아 동시 요청도 하나만 통과시키고, 저장·반환은 그 행 id로만 한다. 빈 행은 「분석 중」이며 5분 지나면 다시 잡을 수 있다(서버가 도중에 죽은 경우). 다음에 열면 `getPortfolioAnalysisFn`으로 저장본을 보인다. 중간에 실패하면 저장하지 않는다. 마지막 조각의 `finishReason`이 `STOP`이 아니면(토큰 한도·안전 차단) 실패로 본다. 포트폴리오를 수정 저장하면 같은 트랜잭션에서 분석을 지운다(사용자 결정 2026-11-03) — 수정 화면은 백테스트를 다시 돌려야 저장되므로 예전 분석은 예전 지표의 설명이 된다. 이름만 바꿔도 지워진다. 기각: 수정 시각 비교로 「다시 분석」 안내만 띄우기(남겨 둘 가치가 작고 판정이 하나 더 생김), 수정 때 자동 재분석(버튼 실행 원칙과 충돌). Gemini 키는 무료 등급이라 과금은 없다(사용자 확인 2026-11-03) — 남용의 피해는 무료 할당량 소진(모두의 AI 분석이 멈춤)이고, 할당량 초과 시 Gemini 동작은 확인하지 않았다.
- **후속 질문**(사용자 결정 2026-11-18): 분석 하나당 질문 `FOLLOWUP_LIMIT`(5)개, 질문 `QUESTION_MAX_LENGTH`(300)자 — 규칙의 정본은 `src/lib/aiFollowup.ts`. 질문·답은 분석 행의 `followups`(jsonb 목록)에 붙여 분석과 함께 지워진다(포트폴리오 수정 시). 한 번에 한 질문만 받는다: `followup_started_at` 잠금을 「분석 있음·5개 미만·잠금 없음(또는 5분 지남)」 조건부 UPDATE 한 문장으로 잡고, 답을 붙일 때·실패할 때 잠금이 그대로인 행만 고친다 — 잠금이 없으면 동시에 여러 요청을 보내 하루 상한을 먼저 쓸 수 있다. 순서는 분석과 같다(잠금 → `loadContext` → 하루 상한 → 스트림). 하루 상한은 분석과 같은 `ai_daily_usage`를 쓴다(따로 나누지 않음 — 배포 뒤 사용량이 하루 1건 안팎). 끊긴 답은 붙이지 않고 질문 수에 세지 않는다. Gemini에는 분석 입력 → 저장 분석 → 앞선 질문·답 → 새 질문을 대화 순서로 보내고, 시스템 규칙에 「이 포트폴리오에 관한 질문만, 매매 권유 금지, 입력에 없으면 모른다고, 5~10문장」을 더한다. 관계없는 질문도 한 개로 센다(거절 답도 Gemini 호출이다). 기각: 대화를 화면에만 두기(서버가 질문 수를 셀 수 없어 남용을 못 막는다), 대화 전용 테이블(분석과 함께 지워지는 목록이면 열 하나로 충분), 질문 몫 상한 따로 두기.
- **대안 백테스트**(사용자 결정 2026-11-18, 고정 대안을 분석에 미리 넣는 방식 대신): 후속 질문의 첫 Gemini 호출에 `run_backtest` 도구를 붙인다. 모델이 바로 글로 답하면 호출 1회, 도구를 부르면 서버가 계산해 돌려주고 도구를 끈(`NONE`) 두 번째 호출로 답을 받는다. 두 번째 호출 몫으로 하루 상한을 1 더 센다. 도구 이름과 상관없이 두 번째 호출 직전에 센다 — 선언하지 않은 이름의 호출에도 거절 응답과 함께 두 번째 호출이 나가므로, 계산 콜백 안에서만 세면 집계가 빠진다(2026-11-24 보안 감사; 실제 Gemini가 그런 호출을 내는지는 미확인). 못 세면 질문 전체가 상한 초과로 끝나고 질문 수에 세지 않는다. 도구는 질문당 한 번(같은 응답에 호출이 여럿이면 첫 호출만 계산하고 나머지는 거절로 답한다), 대안은 `MAX_ALTERNATIVES`(3)개. 규칙의 정본은 `src/lib/altBacktest.ts`: 비중은 저장 규칙과 같게(합 100% ±0.01%p, 10종목 이하, 중복 없음, `etf_infos`에 있는 ETF만, 비중 0은 뺀다), 기간·시작 금액·리밸런싱·적립액은 원래 포트폴리오와 같고 **원래 포트폴리오가 계산된 달을 모두 덮지 못하는 ETF(상장이 늦은 것 등)가 든 대안은 계산하지 않고 이유를 돌려준다** — 다른 달 범위로 계산한 숫자를 나란히 놓으면 비교가 틀린다. 원래 포트폴리오 값도 같은 함수로 다시 계산해 함께 돌려준다(저장 지표와 같은 값, 2026-11-18 CAGR·MDD 일치 확인). 결과는 그 질문 항목의 `backtests`에 넣는다(스키마 변경 없음). 읽을 때 `backtests` 형식이 어긋나면 그 필드만 버린다(질문·답은 남는다). 화면 비교표의 숫자는 이 저장값이고(AI 글이 아니다), 모델에게도 같은 표기(`formatMetrics`)로 돌려준다. 첫 호출은 모델이 낸 부분(도구 호출의 thought signature 포함)을 그대로 두 번째 호출에 돌려준다. 비교표의 「이 비중으로 백테스트」 링크는 백테스트 화면에 `weights`(「VTI:40,BND:60」, 퍼센트)와 원래 포트폴리오의 `start`·`end`(yyyy-MM)·`rebalance`를 넘겨 같은 숫자를 다시 볼 수 있게 한다(사용자 결정 2026-11-18). 화면은 저장된 포트폴리오(`id`)·프리셋이 없을 때만 이 값을 쓰고, 비중이 틀리면 모두 무시, 기간 셋 중 하나라도 틀리면 기간만 기본값(3년·월별)으로 연다. 시작 금액은 넘기지 않는다 — 지표가 모두 비율이라 결과가 같다.
- **진입**(사용자 결정 2026-11-23): 백테스트 결과의 「저장하고 AI 분석」이 저장 뒤 상세 「구성·AI」 탭의 AI 분석 섹션(`#ai-analysis`)으로 연다 — 분석 시작은 그대로 상세의 버튼이다(누를 때만 Gemini). 저장 서버 함수가 그래서 포트폴리오 id를 돌려준다. 상세는 데이터를 받은 뒤에 섹션을 그리고 위 카드(구성·배당)가 늦게 커져 섹션을 밀어내므로, 섹션이 3초 동안 자리를 다시 맞춘다(사용자가 스크롤하면 멈춤). 기각(같은 날): 이동하자마자 분석 자동 시작(새로고침 때 다시 시작되지 않게 막는 처리가 더 필요), 홈에 고정된 분석 예시(글이 낡고 직접 체험이 아님), AI 탭을 맨 앞으로(1단계만 줄어듦).
- 소유자 확인은 세 함수 모두 `PortfolioService.getPortfolioById`(세션 사용자의 포트폴리오만 돌려줌)에 맡긴다.
- **서비스 전체 일일 상한**(2026-11-09): 포트폴리오당 1회 규칙이 못 막는 수정 → 분석 반복·게스트 반복 생성 대비. `ai_daily_usage`(태평양 날짜별 한 행, FK 없음 — 분석 행·게스트가 지워져도 횟수는 남는다, RLS 켬·정책 없음)를 `takeDailyQuota`의 조건부 UPSERT 한 문장으로 올리고, 반환 행이 없으면 `AI_DAILY_LIMIT_REACHED` 오류로 막는다. 날짜는 SQL에서 `America/Los_Angeles`로 계산한다 — Gemini RPD가 태평양 자정에 초기화되고, 한도는 키가 아니라 **프로젝트 단위**다(rate-limits 문서). 상한은 `AI_DAILY_LIMIT`, 무료 RPD 500(사용자가 AI Studio에서 확인)의 80%인 **400**. 0은 중지(조건부 UPDATE는 충돌 행에만 걸려 오늘 행이 없으면 INSERT가 통과하므로 0은 DB 전에 막는다), 0 이상 정수가 아니거나 없으면 설정 오류로 막는다 — **Vercel 운영 환경에 값이 없으면 AI 분석이 멈춘다**, 바꾸면 재배포해야 적용된다. 순서는 `claimSlot` → `buildContext` → 카운터 → 스트림(Gemini 요청은 generator의 첫 `next()`). 카운터 전 실패는 횟수를 쓰지 않고, 카운터에 막히거나 오류면 자리를 돌려준다. 센 뒤 실패·취소는 차감하지 않는다(할당량 소모를 확정할 수 없어 시도를 보수적으로 센다). 보장 범위는 우리 앱의 하루 분석 시도뿐 — Gemini 분당 제한·같은 프로젝트 다른 사용량은 막지 못하고, 429는 일반 오류(재시도)로 보인다. 기각: 호출마다 한 행 쌓는 로그(지금은 전체 횟수만 필요, 세기·넣기 경쟁을 따로 막아야 함. IP별 게스트 제한이 필요해지면 다시 본다).
- Gemini 키(`GEMINI_API_KEY`)와 `src/lib/ai/*`는 서버 전용이다. 화면은 서버 함수로만 부른다.
- 모델 `gemini-3.5-flash-lite`(`src/lib/ai/gemini.ts`)는 Stable이고 종료일이 아직 발표되지 않았다(2026-11-03 docs deprecations 확인). 직전 값 `gemini-3.1-flash-lite`는 가장 이른 종료일이 2027-05-07이라 미리 옮겼다. 유료 단가는 1M 토큰당 입력 $0.30·출력 $2.50으로 3.1(입력 $0.25·출력 $1.50)보다 비싸고, 둘 다 무료 등급이 있다(같은 날 pricing).
- 3.5에서는 `temperature`·`top_p`·`top_k`가 무시되고 이후 세대에서는 400을 낸다고 문서가 밝혀서 넣지 않는다. 생각(thinking)은 기본 `minimal`이다.
- 화면은 마크다운을 그리지 않는다. 그래서 시스템 프롬프트에서 `#`·`*` 기호를 쓰지 말라고 한다. 프롬프트 입력의 단위(비중 0~1 → %, 기간 `yyyy.MM`, 리밸런싱 한국어)는 `portfolioAgent.test.ts`가 지킨다.
- 프롬프트에는 저장 지표 외에 종목 이름·분류(`etf_infos`의 `long_name`·`category`), 연도별 수익률, 최대 낙폭 구간(고점·저점·회복 달), 같은 기간 VTI·QQQ 지표를 넣는다. 분석할 때 서버가 상세 화면과 같은 `simulateMonthlyPortfolio`를 다시 돌려 계산한다(2026-11-03 확인: 다시 계산한 낙폭이 저장 MDD와 같았다). 섹터 비중·주요 보유 종목도 넣는다(2026-11-06): ETF 비중 × ETF 안의 비중(`etf_sector_weights`·`etf_holdings`)을 더해 포트폴리오 전체 대비로 쓰고, 같은 이름 종목은 여러 ETF에서 합산한다. 자료는 주식·리츠 ETF 6개(VTI·VOO·QQQ·VXUS·SCHD·VNQ)에만 있고 — 채권·BIL·GLD·TIP은 「섹터 자료 없음」으로 묶는다 — 배치가 매일 받는 **현재 구성**이며, 보유 종목은 ETF별 상위 10개뿐이라 근사치다. 그래서 프롬프트와 시스템 규칙에 「현재 구성 기준」을 밝히게 했다(같은 날 3펀드로 확인: 섹터 합 90% + BND 10%, 답이 기술 29.24% 쏠림과 그 단서를 인용). 포트폴리오·벤치마크의 Sortino·Calmar도 넣는다(정의는 「계산 정의」, 같은 날 3펀드 Calmar 3.67 = 20.59 ÷ 5.61로 검산). `etf_infos.expense_ratio`·`ko_name`은 ETF 12개 모두 비어 있어 넣지 않는다(2026-11-24 전체 조회). 숫자는 입력 값만 인용하라고 시스템 프롬프트로 지시한다 — 강제는 아니다. 기각(당분간): JSON 구조 답 + 숫자는 화면이 표시(스트리밍을 잃고 저장 형식이 바뀜, 입력 보강 효과를 먼저 본다). 기각(사용자 결정 2026-11-06): 답의 %·$ 숫자를 프롬프트와 대조해 경고하는 사후 검증 — 관측된 숫자 오류가 1건(2026-11-03 VXUS 30%→40%)뿐이고, 2026-11-06 답은 % 숫자 약 20개가 모두 입력과 같았다. 「주식 90%」처럼 비중을 더한 정상 숫자를 따로 허용해야 해 효과 대비 비용이 크다.
- TanStack Start 서버 함수의 `ReadableStream` 반환은 조각 단위로 전달된다(2026-11-03 관측: 「분석 중」 동안 글자 수가 0 → 1,084 → 1,306으로 늘었다). Gemini가 큰 조각으로 보내서 몇 번에 나눠 보인다.

## 인증

- Better Auth. `tanstackStartCookies()` 플러그인 필수. 세션 7일, cookieCache 5분.
- Google OAuth는 `NODE_ENV !== 'production'`에서만 켜진다 — 배포본에는 Google 로그인이 없다.
- `trustedOrigins`는 `BETTER_AUTH_URL` 하나(로컬 `.env.local`은 `http://localhost:3000`)다. 개발 서버를 다른 포트로 띄우면 로그아웃 같은 POST 요청이 `[Better Auth]: Invalid origin`으로 거부되고 화면에는 「로그아웃에 실패했습니다」가 뜬다. 세션 조회(GET)와 게스트 생성(서버 함수에서 `auth.api` 직접 호출)은 영향이 없어 로그아웃만 실패한다(2026-11-02 3001 포트에서 관측). 미리보기 설정(`.claude/launch.json`)도 3000을 쓴다.
- 게스트: `guest_{랜덤}@guest.tmp` 계정을 `signUpEmail` → `signInEmail`로 만든다. `user.isGuest`·`guestExpiresAt`(생성 +24h) 커스텀 필드.
- **HTTP 이메일 가입은 막는다**(2026-11-11): 정식 가입 화면이 없는데 `POST /api/auth/sign-up/email`로 삭제 대상이 아닌 일반 계정을 만들 수 있었다. `disabledPaths: ['/sign-up/email']`은 `/api/auth/*` `onRequest`에서만 404를 내서 게스트 생성(`auth.api.signUpEmail`)은 영향이 없다. 기각: `emailAndPassword.disableSignUp` — 가입 엔드포인트 안에서 막아 게스트 생성까지 막힌다(1.6.10 `dist/api/routes/sign-up.mjs`). 확인: 로컬에서 그 경로·끝 슬래시·대문자 변형 모두 404, 계정 생성 0건, 게스트 생성·로그아웃 정상. 이메일 로그인(`/sign-in/email`)은 열려 있지만 게스트 비밀번호는 서버 밖으로 나가지 않는다.
- **게스트 생성에는 호출 제한이 없다.** better-auth의 rate limit(운영에서 기본 켜짐, 가입·로그인 10초 3회, 기본 저장소 메모리)은 `/api/auth/*` HTTP 요청의 `onRequest`에서만 건다(1.6.10 `dist/api/index.mjs`). `guestLoginFn`은 서버에서 `auth.api.*`를 직접 불러 이를 거치지 않는다(2026-11-09 코드 확인). 그래서 Vercel Firewall 속도 제한 규칙을 게스트 생성 주소에 건다(사용자 선택 2026-11-24, 앱 코드 제한 대신 먼저 시도). 서버 함수 주소는 운영 빌드에서 `sha256(파일 경로--함수 이름)`이라 이름을 바꾸면 조용히 달라지므로, `vite.config.ts`의 `serverFns.generateFunctionId`로 이 함수만 `/_serverFn/guest-login`에 고정했다(2026-11-24 로컬 빌드에서 클라이언트·서버 모두 이 id 확인). Hobby 플랜은 속도 제한 규칙 1개, 기준 IP·JA4, 고정 창 10초~10분(Vercel 문서, 대시보드에서 다시 확인 필요). 규칙은 2026-11-24 운영에 설정했고(Request Path = `/_serverFn/guest-login`, 기준 IP), IP당 5분에 5번을 넘으면 막고, 막히는 것을 사용자가 확인했다. 값을 바꾸면 이 문장도 고친다(현재 값의 정본은 Vercel 대시보드 Firewall 규칙). IP를 바꿔 가며 보내는 호출은 막지 못한다. 함수 이름을 바꾸면 고정이 풀려 규칙이 빗나간다.
- **받아들인 약점**(사용자 결정 2026-11-11, 포트폴리오용이라 실사용자가 없다): ① 위 호출 제한 없음·메모리 저장소 rate limit(Vercel 여러 인스턴스에서 약할 것으로 봄, *가설*) — 피해 상한은 AI 일일 상한과 게스트 자동 삭제가 막는다. ② ETF·시장·백테스트 서버 함수는 세션 검사가 없다(공개 데이터, DB 부하만). ③ 게스트 생성이 가입 → `isGuest` 기록 → 로그인 순서라 그 사이 실패하면 삭제 대상이 아닌 빈 일반 계정이 남는다(실제 발생은 조회하지 않음). 실사용자를 받게 되면 다시 본다.
- **세션에 IP를 저장하지 않는다**(2026-11-10, 사용자 결정): 쓰는 곳이 없어 `databaseHooks.session.create.before`로 `ipAddress`를 빈 값으로 덮는다. 기각: `advanced.ipAddress.disableIpTracking` — `getIp`가 null을 돌려 rate limiter가 「IP를 모름」으로 제한을 통째로 건너뛴다(1.6.10 `dist/api/rate-limiter/index.mjs`), 이메일 로그인 시도 제한을 잃는다. IP는 rate limit 판정에만 요청 중에 쓰인다(기본 저장소 메모리). 확인: `x-forwarded-for: 203.0.113.5`를 실은 `signInEmail`로 만든 세션의 `ipAddress`가 빈 값(테스트 계정은 삭제). 게스트 세션은 원래도 헤더 없이 `auth.api`로 만들어 빈 값이었다. 이전에 저장된 값(세션 36개 중 8개)은 같은 날 사용자 승인으로 빈 값으로 지웠다(이후 0개).
- **게스트 삭제는 앱 밖 pg_cron 작업이 한다**(2026-10-27 사용자가 Supabase 대시보드에서 확인). `cleanup-tmp-users`(jobid 4), 일정 `0 18 * * *`(매일 18:00 UTC = 03:00 KST, 사용 중 로그아웃을 피하려고 2026-10-27 사용자가 `0 0 * * *`에서 변경. UTC 해석은 *가설*, `cron.job_run_details`로 첫 실행 확인 필요), 명령 `DELETE FROM "user" WHERE "isGuest" IS TRUE AND "createdAt" < NOW() - INTERVAL '1 day'`. 세션·계정·포트폴리오는 FK cascade로 함께 지워진다. 그래서 실제 수명은 만든 시각에 따라 24~48시간이다. 조건은 `guestExpiresAt`이 아니라 `createdAt`을 유지한다 — 값이 같고(+24h), NULL인 계정도 빠지지 않는다. 이 정의는 저장소에 없고 앱 DB 계정으로는 `cron` 스키마를 읽을 수 없다.
- 앱 코드는 만료를 강제하지 않는다 — `guestExpiresAt`(+24h)은 저장만 하고 읽는 곳이 없다(2026-10-27 `clearGuestAccount`·`getGuestAccountInfo` 삭제). 만료 뒤에도 삭제 전까지는 게스트 세션으로 이용할 수 있다(2026-10-27 관측).
- 화면 안내(Home·로그인, 2026-10-28부터 백테스트 저장 버튼 위, 2026-11-02부터 포트폴리오 목록)는 2026-10-27부터 「생성한 뒤 하루가 지나면 그다음 새벽 3시에 자동 삭제」라고 알린다. cron 일정을 바꾸면 이 문구도 함께 바꾼다.
- 인증 가드는 `_authenticated.tsx`의 `beforeLoad`에서 세션 없으면 `/login`으로 redirect. 반대로 `/login`은 `beforeLoad`에서 세션이 있으면 `/`로 보낸다(로그인 상태에서 게스트를 다시 만들면 기존 게스트 데이터를 잃기 때문, 2026-11-02 `docs/design/login.md` LG-1).
- **서버 렌더되는 화면에서 세션 값으로 그리는 부분은 `Route.useRouteContext()`의 `session`(위 `beforeLoad`가 넣는다)을 쓴다.** `authClient.useSession()`은 서버에서 세션이 없고 클라이언트에서 나중에 생긴다. 백테스트 화면(지연 로딩)은 클라이언트 첫 렌더 때 이미 세션이 있어 게스트 안내가 서버 HTML과 달라졌고 hydration 오류가 났다(2026-10-29 관측). Home `titleComponent`도 같은 이유로 2026-11-02에 `useRouteContext({ from: '/_authenticated' })`로 바꿨다. 지금 앱에서 `authClient.useSession()`을 쓰는 화면은 없다.

## 개인정보 처리방침

화면은 `/privacy`(`src/routes/privacy.tsx`, 로그인 없이 열림, 로그인 화면·사이드바 아래 링크). 문구가 기대는 사실과 결정만 둔다 — 아래가 바뀌면 화면 문구도 바꾼다.

- 운영자 이름·연락처는 적지 않는다(사용자 결정 2026-11-11). 권리 항목은 직접 삭제와 자동 파기만 쓴다. 한국 개인정보보호법상 보호책임자 연락처 기재 의무는 검토하지 않았다.
- 서버 지역: Supabase는 서울(DB 풀러 호스트 `aws-0-ap-northeast-2`, 대시보드 Region으로 다시 확인하지 않음). **Vercel 함수 지역은 서울 `icn1`로 정했다**(사용자 결정, 2026-11-11 설정). 응답 `X-Vercel-Id`가 첫 배포 때 `icn1::iad1::…`에서 설정 후 `icn1::icn1::…`로 바뀌어, 두 번째 값을 함수 지역으로 읽는다. 그래서 국외 이전은 Gemini만 적는다.
- Gemini로 보내는 것은 종목·비중·계산 지표뿐이다 — 포트폴리오 이름·설명은 프롬프트에 없다(2026-11-11 `portfolioAgent.ts` 확인). 프롬프트에 사용자 입력 글을 넣게 되면 처리방침도 고친다.
- Gemini 무료 등급 약관(`aistudio.google.com/docs/terms`, 2026-03-23 시행, 2026-11-11 읽음): 무료 등급의 입력·응답은 Google 제품 개선에 쓰이고 사람이 검토할 수 있으며, 개인정보를 보내지 말라고 권한다. 유료 등급은 개선에 쓰지 않는다. EEA·스위스·영국 최종 사용자에게는 유료 등급만 쓸 수 있다.
- 브라우저 저장소(localStorage 등)와 분석 도구는 쓰지 않는다(2026-11-11 `src` 검색). 쿠키는 better-auth 세션 토큰과 세션 캐시뿐이다.
- 시행일은 첫 배포일 2026-11-11에서 시작했다(사용자 결정). 문구를 바꾸면 시행일도 고친다 — 2026-11-23 게스트 삭제 문구(「만든 지」→「생성한 뒤」)를 바꾸며 시행일을 2026-11-23으로 고쳤다(사용자 결정, 운영 배포 전).

## 계산 정의

- 시뮬레이션은 **월간** 데이터(`etf_prices_monthly`) 기준이다. 모든 자산에 가격이 있는 월(`getCommonMonths`)만 쓴다.
- 리밸런싱 시점: 월간=매월, 분기=3·6·9·12월, 반기=6·12월, 연간=**1월**.
- Sharpe는 **무위험 수익률 0** 가정(`cagr / volatility`). 같은 기준으로 Sortino = CAGR ÷ 하방 편차(0 아래 월 수익률만 제곱해 **전체** 개월 수로 나눈 제곱근 × √12), Calmar = CAGR ÷ |MDD|다(`calculateRiskRatios`). 하락한 달·낙폭이 없으면 null. 저장하지 않고, AI 분석 프롬프트와 포트폴리오 상세 「성과 지표」 타일이 월별 시뮬레이션으로 계산한다(2026-11-09).
- **외부 대조**(2026-11-23): Portfolio Visualizer와 기준 포트폴리오 5개(리밸런싱 4종 모두)가 CAGR ±0.1%p·MDD ±0.5%p·변동성 ±0.1%p 안에서 같다 — `pvReference.test.ts`가 그날 DB 가격을 고정한 파일로 지킨다(데이터가 아니라 엔진을 지킨다). 정의 차이 둘: 앱의 시작 달은 그달 **말** 매수라 PV 시작보다 한 달 늦다(PV 2017-01 = 앱 2016-12), 샤프는 앱이 무위험 0, PV는 단기국채를 뺀다(3펀드 0.84 vs 0.70). 연간 리밸런싱도 앱은 1월 말, PV는 연말이다 — 3펀드 MDD 차이 0.11%p가 이것으로 보이나 *가설*. 경위는 `done.md` 「[외부 대조](done.md#pv-check)」.
- `portfolio_assets.weight`는 0~1. 저장 스키마(Zod)가 비중 합 1을 0.0001 오차로 검증한다.
- 시뮬레이션·지표는 `src/lib/finance/` 한 벌을 백테스트·상세·Home이 함께 쓴다. 규칙은 사용자 결정이다(2026-10-22): 소수 주·현금 0, 변동성은 월 수익률 표본 표준편차 × √12, CAGR은 실제 개월 수 기준. 경위는 `done.md` 「lib 정리·데이터 결함 수정」.
- 저장 지표 단위: `totalReturn`은 퍼센트, `cagr`·`mdd`·`volatility`는 비율, `sharpRatio`는 배수다.
- **마감 전인 이번 달은 연 환산 지표를 왜곡한다.** 월 행의 날짜는 그달의 마지막 거래일(이번 달은 지금까지의 마지막 거래일, 2026-10-30에 10-23)인데, CAGR은 `값 개수 − 1`을 개월 수로 세고 변동성은 월 수익률로 잰다. 그래서 백테스트는 종료를 지난달까지로 막는다(기간 프리셋·직접 선택 공통, 사용자 결정 2026-10-30). Home 비교 차트는 오늘까지를 쓰지만 누적 수익률만 보여 영향이 없다. 포트폴리오 상세(성과·위험·수익 버블 차트)는 저장된 시작·종료일 범위로 계산하므로, 종료일이 지난달 이하면 영향이 없다. 그래서 저장 서버 함수도 종료 월을 지난달 이하로 막는다(`latestClosedYearMonth`). 서버는 사용자 시간대를 모르므로 가장 앞선 시간대(UTC+14)의 지난달을 기준으로 한다 — UTC로 자르면 KST 월초 9시간 동안 지난달이 거부된다(2026-11-02 결정·반영). 이 검사 전에 저장된 행은 2026-11-02 기준 0건이었다.
- 백테스트 저장 시작일은 입력한 시작일이 아니라 **실제 계산이 시작된 달**(모든 종목에 가격이 있는 첫 달)이다. 「최대」(2000-01)나 상장 전 기간이 섞이면 둘이 다르다. 종료일은 입력값 그대로다(사용자 결정 2026-10-28, `docs/design/backtesting.md` 결정 2 후속).
- **롤링(2차, 2026-11-10)**: 직전 12·36개월 창의 연환산 수익률(실제 개월 수로 연환산)과 변동성(월 수익률 표본 표준편차 × √12) — 지표 타일과 같은 규칙(`rollingStats`). 창을 고를 수 있는 최소 기간은 창 + 12개월(롤링 점이 1년치는 있어야 선으로 읽힌다).
- **배당(2차, 2026-11-10)**: 시뮬레이션 안에서 받은 금액으로 센다. 달 m의 배당 = 종목마다 (전달 말 리밸런싱 뒤 보유 금액 × 그달 주당 배당 ÷ 전달 **종가**) — 시뮬레이션은 수정 종가로 돌아 보유 수량이 실제 주식 수가 아니므로 금액을 종가로 나눠 배당률로 바꾼다(`simulateMonthlyPortfolio`의 `holdingValues`, `dividendIncome`). 연도별 배당률 = 그해 배당 ÷ 직전 해 마지막 달 포트폴리오 가치(첫 해는 시작 금액), 최근 12개월 = 마지막 12개월 배당 ÷ 마지막 달 가치. 첫 달(매수 달)은 세지 않는다. 수정 종가가 재투자를 전제하므로 「받아서 다시 투자한 배당」이고, 지급 월 기준이라 배당락일과 몇 주 어긋날 수 있다. 기각: 종목 배당률을 목표 비중으로 더하는 근사(같은 날 처음 만들었다가 사용자 요청으로 금액 기준으로 바꿈 — 시작 금액을 정할 수 있어 금액이 더 쓸모 있고, 리밸런싱 사이 비중 변화도 반영된다).
- **시장 민감도·상관(3차, 2026-11-10)**: 누적 수익률 차트와 같은 기간의 월 수익률로 화면에서 계산한다(종목 최대 10개라 서버 계산은 필요 없다 — plan의 「O(N²) 서버 검토」는 해당 없음). 베타 = 표본 공분산 ÷ 벤치마크 분산, 알파 = 젠슨 알파(무위험 0, 샤프와 같은 기준) (평균 월 수익률 − β × 벤치마크 평균) × 12, R² = 상관계수², 12개월 미만이면 계산하지 않는다(`marketSensitivity`). 벤치마크 월 수익률은 차트 계열(`benchmark_data.cumulative_value`)에서, 종목은 수정 종가에서 낸다. 상관 칸 색은 의미색 대신 primary 농도(≥0.7 진하게, ≥0.4 연하게). 종목에 있는 벤치마크(VTI)는 행렬에 한 번만 둔다.
- **비용**: 운용보수는 ETF 가격(수정 종가)에 이미 빠져 있으므로 따로 빼지 않는다 — 빼면 이중 차감이다. 매매 수수료·세금은 반영하지 않고 화면 문구로 알린다. 기각(사용자 결정 2026-11-06): 리밸런싱 매매액 × 수수료율 차감 — 시뮬레이션·설정·저장·AI 프롬프트를 모두 바꿔야 하는데 ETF 매매 수수료가 거의 0이라 결과 차이가 작다.
- **현금 비중은 단기국채 ETF `BIL`을 일반 종목으로 고른다**(사용자 결정 2026-11-06). 비중 합 100% 규칙은 그대로다. 배치 저장소 `DEFAULT_ETF_TICKERS`에 넣으면 앱의 ETF 목록(`getEtfList`, `etf_infos` 전체)에 따로 코드 없이 나타난다(2026-11-06 Actions 적재 후 확인: 일별 2007-05-30부터, VTI 60·BIL 40 「최대」가 2007-05에 시작). SGOV는 상장이 2020-05라 그를 넣은 포트폴리오의 계산 시작이 2020년 이후로 밀려 기각했다(BIL은 2007-05). 기각: 비중 합 100% 미만을 현금으로 보기(검증·시뮬레이션·저장·프롬프트가 바뀌고 0% 현금은 고금리 기간을 왜곡), 0% 수익 가상 현금 종목(같은 왜곡).
- **적립식**(사용자 결정 2026-11-20): `portfolios.monthly_contribution`(기본 0 = 일시불). 첫 달을 뺀 매달 그달 월말 가격으로 **목표 비중대로** 산다 — 「모자란 종목 먼저」는 매달 새 돈으로 하는 부분 리밸런싱이 섞여 「리밸런싱 주기」 설정의 뜻이 흐려져 기각. 성과는 펀드처럼 단위로 잰다(입금은 입금 전 단위 가격으로 단위를 산다) → `performanceValue`·`cumulativeReturn`·`monthlyReturn`은 입금 효과를 뺀 값(TWR)이고 **모든 성과 지표·연도별 수익률·낙폭·민감도는 이 값으로 계산한다**. 평가액(`portfolioValue`)을 지표에 넣으면 입금이 수익으로 잡힌다(실측: 3펀드 2021-12~2024-12, 매달 $500 — 총수익률 234.89%·MDD −4.78%, 입금 효과를 뺀 값 15.10%·−24.36%). 투자자 기준 숫자는 따로 보인다: 넣은 원금·평가 금액·원금 대비·IRR(`calculateMoneyWeightedReturn`, 저장하지 않고 시뮬레이션에서 다시 계산). 적립 0이면 결과가 이전 엔진과 비트 단위로 같다. 배당 수익률의 기준 금액은 평가액 그대로라 적립 중인 해는 약간 높게 나온다(받아들임). 경위·검증은 `done.md` 「[적립식](done.md#recurring)」.
- 포트폴리오 종목은 최대 10개(`MAX_PORTFOLIO_ASSETS`, 저장 스키마·서버 검증 공통). 비중 파이 색을 서로 구분되게 10개까지만 준비하기로 한 사용자 결정이다(2026-10-28, 결정 8).

## DB

- 가격 컬럼은 `Decimal`이고 상당수가 nullable(`close`·`adjclose` 등) — 숫자 변환·null 처리를 서비스에서 한다. DTO 팩토리(`interface/dto/`)가 Prisma 모델과 앱 타입을 분리한다.
- `etf_prices_monthly.year_month` 형식은 `"2020-01"` 문자열.
- `portfolio_settings.start_date`·`end_date`는 `@db.Date`다. 브라우저의 로컬 자정을 그대로 보내면 KST에서 하루 앞선 날짜가 저장된다. 그래서 보낼 때는 같은 달력 날짜의 UTC 자정으로, 받을 때는 같은 달력 날짜의 로컬 자정으로 바꾼다(`src/lib/calendarDate.ts`).
- ETF 가격·월별·벤치마크(`etf_prices`·`etf_prices_monthly`·`benchmark_data`)는 별도 저장소 `portfolio-visualizer-batch`(Yahoo Finance, GitHub Actions 매일 00:00 UTC)가 넣는다. 벤치마크는 월말 `adj_close`(수정 종가) 기준이다. 2026-10-22에 배치 결함을 고치고 다시 적재했다(`done.md` 「lib 정리·데이터 결함 수정」).
- 배치의 동작 중 이 앱에 영향을 주는 것(2026-11-02 확인, 배치 저장소 `batch.py`·`migrator.py`):
  - 일별 가격은 종목마다 저장된 마지막 날짜의 14일 전부터 다시 받는다. 배치가 며칠 멈췄다가 다시 돌면 빈 거래일이 저절로 채워진다.
  - 월별 행은 매 실행 지난달·이번 달을 다시 계산해, 그달 행의 날짜·가격을 그때까지의 마지막 거래일 값으로 바꾼다. 일별 데이터가 아직 없는 달(월초)은 건너뛴다(`13921c5`).
  - **월별 행의 `updated`·`created`는 갱신 시각이 아니다.** 행을 고칠 때 이 열은 그대로 둔다(2026-10 행은 `updated` 10-22인데 가격은 10-23·10-30 종가로 바뀌어 있었다). 데이터가 최신인지는 일별 `etf_prices`의 `date`·`created`로 본다.
  - 워크플로의 Python은 `'3.12'`(패치 미고정)이다. `ubuntu-latest`가 Ubuntu 26.04로 바뀌자 고정해 둔 3.12.3 빌드가 없어 설치 단계에서 실패했다(`28b1190`, 경위는 `done.md` 「가격 수집 중단」).
- `etf_prices_monthly`의 `dividend`·`close`에 NULL은 없다(2026-11-10 전체 조회, 배당 없는 달은 0). 마지막 행은 끝나지 않은 이번 달이다. `etf_holdings`·`etf_sector_weights`는 주식·리츠 ETF 6개(VTI·VOO·QQQ·VXUS·SCHD·VNQ)에만 있다(섹터 11개·상위 10종목, 2026-11-24 조회). GLD·TIP은 Yahoo에 자료가 없다. 포트폴리오 상세 「구성 들여다보기」와 ETF 상세 「구성」이 쓴다.
- **ETF 상세 `/etf/$symbol`**(2026-11-09): 진입은 포트폴리오 상세의 자산 칩뿐(목록 항목은 항목 전체가 링크라 칩을 링크로 두지 않는다). 성과는 그 ETF 100%·$10,000 포트폴리오로 백테스트와 같은 계산을 쓰고, 같은 종목의 벤치마크 선(VTI·QQQ)은 뺀다. 기본 기간은 「상장 이후」 — 백테스트 「최대」는 2000-01부터라(연도 선택 하한) 1999-03 상장인 QQQ가 잘려서 ETF 상세는 시작을 1990-01로 두고 첫 가격 달부터 계산한다. 운용보수는 DB에 값이 없어 표시하지 않는다.
- 호스팅은 Supabase PostgreSQL.
- **public 스키마의 모든 테이블은 RLS 켬·정책 없음이다**(2026-11-11, 사용자 승인) — anon·authenticated(PostgREST)는 기본 거부다. 쓰는 쪽은 모두 RLS를 우회한다: 앱 `DATABASE_URL`은 `postgres`(`rolbypassrls`), 배치·cap-tracker는 supabase-py + `sb_secret_` 키(로컬 `.env` 확인, GitHub Secrets 값은 *가설*). 새 테이블도 RLS를 켜고 정책을 만들지 않는다 — anon 권한은 대부분의 테이블에 남아 있어 RLS가 실질적인 차단이다. 경위는 `done.md` 「[RLS 정리](done.md#rls)」.
- 시장 분석의 `analyze_ranking`·`analyze_data`는 별도 저장소 `portfolio-visualizer-cap-tracker`(GitHub Actions, 평일 23:30 UTC 예약)가 넣는다. `snapshot_date`는 실행 시점의 UTC 날짜라서, 제시간에 돌면 거래일과 같고 늦게 돌아 자정을 넘기면 다음 날이 된다(2025-12~2026-03은 대부분 23:40~23:59, 2026-09 이후는 01:30~04:00 UTC 관측). 그래서 거래일은 `snapshot_date`가 아니라 `created_at`으로 정한다(정본: `marketService.server.ts`의 `getTradingDate`). 같은 배치가 2년치 가격을 매번 다시 받기 때문에, 과거 스냅샷 날짜와 같은 날짜의 가격 행이 나중에 생긴다.
- 수집 원본(Yahoo 스크리너)은 GOOG/GOOGL, BRK-A/BRK-B처럼 한 회사의 주식 종류마다 따로 행을 주고, 각 행에 회사 전체 시가총액을 붙인다(2026-10-26: GOOGL $3.92T, GOOG $3.88T). 그대로 두면 순위·트리맵에서 같은 회사를 두 번 센다. 그래서 서비스에서 대표 티커만 남기고 순위를 다시 매긴다. 전날 스냅샷에도 같은 규칙을 쓴다. 회사 순위 사이트(companiesmarketcap 등)도 회사당 한 줄이다. 짝 목록의 정본은 `src/lib/server/marketShareClasses.ts`다.
- 표시 개수와 수집 개수는 따로 정한다. 화면은 같은 회사를 거른 뒤 상위 30개(`marketService.server.ts`의 `DISPLAY_LIMIT`)를 보여 주고, 수집 개수는 cap-tracker `main()`의 `limit`이 정한다. 2026-10-27에 30에서 50으로 바꿨다. 반영 전 스냅샷은 30개라 거르면 28개만 남는다. cap-tracker는 `analyze_ranking`에 그냥 `insert`하고, 테이블에는 (symbol, snapshot_date) 유니크 키가 있다. 그래서 그날 스냅샷이 한 행이라도 있으면 수집을 건너뛴다(2026-10-27 `b07338d`, 그 전에는 limit 미만이면 다시 넣다가 중복 키로 실패했다). 같은 날 다시 돌려도 빠진 종목은 채워지지 않는다. 우선주처럼 상세 데이터가 불완전한 종목은 수집에서 빠진다(2026-10-27 실행: 50개 중 JPM-PC·JPM-PD 제외, 48행 저장).
- 로고는 cap-tracker가 야후 `website`로 Google 파비콘을 받아 기본 지구본이면 비워 둔다. 2026-10-27 확인: 월마트는 야후 웹사이트가 투자자용 `stock.walmart.com`이라 지구본이 나오고 `walmart.com`은 정상이다. 버크셔는 사이트에 파비콘 자체가 없다(`/favicon.ico` 404). 그래서 cap-tracker는 지구본이면 주 도메인으로 한 번 더 시도하고, 화면은 로고가 없거나 못 불러오면 티커 글자로 대신한다(`components/market/companyLogo.tsx`).

## 스타일 시스템

Revolut 디자인을 기조로 2026-05~06에 적용했다(경위는 `done.md`). 원본 레퍼런스 문서는 2026-10-19에 삭제했다 — 외부 자료라 다시 구할 수 있고, 아래 선택만 이 프로젝트의 것이다.

- **서체는 Pretendard 하나.** `public/fonts/` 로컬 `@font-face`(400/500/600/700). 신규 폰트 추가 금지. ApexCharts 옵션·툴팁 인라인 `font-family`도 Pretendard. Revolut 원본의 Aeonik Pro/Inter는 쓰지 않는다(Inter는 한 번 적용했다가 Pretendard로 되돌렸다).
- **색은 semantic token만** — `bg-white`→`bg-background`/`bg-card`, `text-gray-900`→`text-foreground`, `text-gray-500/600`→`text-muted-foreground`, `border-gray-*`→`border-border`, `bg-gray-50/100`→`bg-muted`/`bg-secondary`, 반전 영역 `text-white`→`text-background`. 상승/하락 등 **의미색**(green/red/blue)은 예외로 유지.
- **상승/하락 색은 미국식**: 상승 `text-green-700`, 하락 `text-red-700`, 보합 `text-muted-foreground`(흰 카드에서 4.5:1 이상, 계산값). `text-green-600`·`text-destructive`는 대비 미달이라 방향 표기에 쓰지 않는다. 새 토큰 없음(`decisions.md` 2026-10-19).
- **등급 표시는 의미색을 쓰지 않는다**: 위험도 같은 등급에는 green/red/`destructive`를 쓰지 않고, 중립 outline 배지와 모양(점 게이지)으로 단계를 나타낸다(`decisions.md` 2026-10-20).
- **안내 상자**: 새 Alert 컴포넌트 없이 `div role="note"` + `bg-muted rounded-lg px-4 py-3 text-sm text-foreground` + lucide `Info`(`size-4`, `aria-hidden`)를 쓴다(게스트 안내 `src/components/guestNotice.tsx`).
- **부가 설명은 제목 옆 ⓘ Popover**(`src/components/sectionTitle.tsx`): 계산 기준·자료 출처·근사치 안내는 본문에 늘어놓지 않는다(사용자 피드백 2026-11-09, 「정보가 과도하게 집약된 느낌」). hover 툴팁이 아니라 Popover인 이유: 2026-10-28 백테스트 지표의 ⓘ 툴팁을 휴대폰 터치에서 볼 수 없어 뺐다(backtesting 결정 10·11). 지표 타일의 설명 한 줄은 그 결정대로 늘 보인다. 지금은 포트폴리오 상세의 성과 지표·낙폭·연·월 수익률·구성 카드에만 있다.
- **비중 표기**: `60%`·`12.5%`(소수 최대 1자리, 부호 없음). 정본은 `src/components/home/portfolioPresetsModel.ts`의 `formatWeightPercent`와 그 테스트다.
- **금액·퍼센트 표기**: `$1,234.50` / `+$7.82` / `-$0.01` / `$0.00` / `+1.21%`. 반올림해 0이면 부호 없음. 시가총액처럼 큰 금액은 `$4.85T`·`$419.89B`로 줄인다. 규칙의 정본은 `src/lib/utils.ts`의 `formatUsd`·`formatSignedUsd`·`formatSignedPercent`·`formatUsdCompact`와 그 테스트다.
- **인라인 스타일 금지**(`style={{}}`). 예외는 JS 런타임 값(ApexCharts 옵션 등) — 가능하면 `getComputedStyle()`로 CSS 변수와 연동.
- **기계 강제: `scripts/design-check.mjs`** — `src/`의 무채색 하드코딩(`white`·`black`·`gray`/`slate`/`zinc`/`neutral`/`stone`), `.tsx`의 `style={{`, Pretendard 외 `font-family`. 의미색과 문자열 HTML의 `style="..."`(차트 툴팁)은 보지 않는다. 예외는 스크립트의 `EXCEPTIONS`에만 두고 여기에 이유를 적는다:
  - `ui/dialog.tsx`의 `bg-black/50` — 모달 스크림. 토큰은 모드에 따라 뒤집혀서 쓸 수 없다.
- `styles.css`의 `@utility scrollbar-hide`는 Tailwind v4에 없는 유틸리티를 보완한 것이다(새 토큰 아님, `decisions.md` 2026-10-20 M-2).
- **가로 캐러셀**: 휠 가로 변환과 마우스 드래그를 쓰지 않는다. 이동은 버튼(`icon-sm`, `aria-controls`, 끝에서 `aria-disabled`), 포커스 가능한 `role="region"`(←/→ 기본 동작), 터치 기본 스와이프로 한다. `snap-x snap-mandatory` + `scrollbar-hide`를 쓰고, 스크롤 컨테이너에 `relative`를 둔다(안쪽 `sr-only`가 밖으로 새면 문서가 가로로 넓어진다). 끝 판정과 넘기는 양의 정본은 `src/lib/horizontalScroll.ts`와 그 테스트다.
- **넓은 표의 좁은 폭 대응은 화면 폭이 아니라 컨테이너 폭으로 한다**(`@container` + `@3xl:` 등). 사이드바가 `md`(768px)부터 펼쳐져서, 태블릿 세로(768px)의 본문이 휴대폰 가로(640px)보다 좁다(2026-10-26 측정: 표 영역 414px 대 573px). 좁을 때는 덜 중요한 열을 숨기거나, 숨길 열이 없으면 첫 열을 `sticky left-0` + 불투명 `bg-card`로 고정한다. 지금은 시장 분석 두 표에만 적용돼 있다.
- **탭은 `ui/tabs.tsx`(Radix, 알약형 `rounded-full` 묶음 `bg-muted` + 테두리, 선택은 `bg-primary` 채움)**. 처음엔 선택을 `bg-card` + 옅은 그림자로 했다가 「구분감이 부족하다」(사용자, 2026-11-10)로 기간 프리셋 버튼과 같은 primary 채움으로 바꿨다. 고른 탭은 라우트 검색 파라미터에 둔다(포트폴리오 상세 `?tab=`). Radix 탭은 `mousedown`·포커스로 바뀌어 스크립트의 `element.click()`으로는 전환되지 않았다(2026-11-10 관측, 실제 클릭·← → 키는 정상) — 브라우저 점검 때 주의.
- **Button 기본 `type`은 `button`이다**(`ui/button.tsx`). 폼 안 보조 버튼이 저장 폼을 제출하던 버그(백테스트 H-4) 때문에 바꿨다. 폼 제출 버튼은 `type="submit"`을 명시한다(사용자 결정 2026-10-28).
- **선택 상자 이름**: `CustomSelect` 트리거는 `role="combobox"`라 안의 글자로 이름을 얻지 못한다(sr-only 접두를 넣었을 때 접근성 트리의 이름이 비어 있었다, 2026-10-29 관측). `ariaLabel`로 `aria-label`을 준다. 선택한 값은 트리거 내용으로 따로 읽힌다.
- 크기: Button `rounded-full`, default `h-12`/lg `h-14`/sm `h-9`. 페이지 카드(`ui/card.tsx`, Home의 섹션 카드)는 `rounded-xl`(28px) + `border border-border`, shadow 미사용. 카드 안의 행·타일·오류 박스·툴팁은 `rounded-lg`(20px). 토큰은 `--radius-lg` 20px, `--radius-xl` 28px(`styles.css`). Input `h-14`.
- 캔버스: 로그인·사이드바는 dark, 메인 콘텐츠는 light.
- 어두운 영역(사이드바) 포커스는 `focus-visible:ring-2 ring-sidebar-foreground`(흰색)를 쓴다. 로딩 표시는 `role="status"` + sr-only + `animate-pulse motion-reduce:animate-none`, 스피너는 회전을 유지한다(`decisions.md` 2026-10-21 L-1).
- 차트: light 유지. 툴팁 `bg-card border border-border rounded-lg`(shadow 없음), grid `#e2e2e7`.
  - 차트 팔레트: `src/lib/resource.ts`의 `chart-1`~`chart-10`(브랜드 톤, 2026-11-03). `chart-1`은 앱 기본 파랑(`--primary` #494fdf)이며 「내 포트폴리오」 전용이라 종목 버블에는 쓰지 않는다. 비중 파이는 1번부터 순서대로, 종목 버블은 2번부터 쓴다. 초록·빨강(`chart-7`·`chart-8`)은 종목이 7개 이상일 때만 나온다. `styles.css`의 `--chart-1`~`--chart-10`(Tailwind `bg-chart-N`·`fill-chart-N`)이 같은 값이다. 차트 라이브러리는 `twColor`, 클래스를 쓸 수 있는 곳(추천 포트폴리오 비중 막대·칩 색점)은 토큰을 쓴다. 두 값이 같은지는 `portfolioPresetsModel.test.ts`가 확인한다. 색은 종목이 아니라 비중 순서로 정한다(파이와 같음). 그래서 같은 종목도 포트폴리오마다 색이 다를 수 있고, 프리셋 데이터는 비중 큰 순으로 적는다.
  - 비교 차트 계열: 벤치마크는 무채색 점선(VTI `chart-10` 슬레이트 대시, QQQ `gray-800` 점; 2026-11-03 남색·자홍에서 변경), 포트폴리오·프리셋은 `chart-1`~`chart-6` 실선. red/green 계열 금지(의미색). 색·선 모양은 시리즈 순서가 아니라 키로 매핑한다(정본: `src/components/home/benchmarkChartModel.ts`). 툴팁 값 글자는 `text-foreground`이고 시리즈 색은 선·견본에만 쓴다. 차트 아래 「표로 보기」 표는 수익률 열만 방향색(상승 green-700·하락 red-700)을 쓴다 — 누적 수익률 표의 최종 누적 수익률, 리스크-수익률 표의 연환산 수익률. 성과 지표 타일(누적 수익률·CAGR)과 같은 규칙이고, 변동성은 위험 크기라 색을 쓰지 않으며, 툴팁은 그대로 둔다(사용자 결정 2026-11-09). 두 표의 테두리 상자·흐린 머리글은 `src/components/tableStyles.ts`.
  - 접근성은 `role="img"` 래퍼 대신 `chart.accessibility.description`을 쓴다(ApexCharts 5가 SVG에 `role="application"`·범례 버튼·키보드 이동을 넣는데 `role="img"`가 이를 가린다).
  - ApexCharts 5.11의 `series[].hidden`은 범례만 흐리게 하고 선은 그렸다(2026-10-20 관측). 기본 숨김은 `chart.events.mounted`에서 `hideSeries`로 한다.
  - `tooltip.custom` HTML은 Apex 기본 툴팁 상자(`.apexcharts-tooltip`, 각진 배경) 안에 들어간다. 그대로 두면 `rounded-lg` 모서리 밖으로 검은 배경이 비친다(2026-10-29 백테스트 파이에서 관측). 차트를 감싼 요소에 그 상자의 배경·테두리·그림자를 지우는 클래스를 붙인다. 정본은 `src/components/backtesting/backtestingChartModel.ts`의 `APEX_TOOLTIP_RESET_CLASS`이고, Home `benchmarkCharts`의 `CHART_AREA_CLASS`도 같은 처리를 한다.
  - 트리맵 라벨 글자색: `dataLabels.style.colors` 배열은 계열 인덱스로 골라 타일마다 바뀌지 않는다. `dataLabels.distributed: true`일 때만 데이터 인덱스로 고른다(2026-11-02, `DataLabels.js` 확인·브라우저 관측).
  - 트리맵은 라벨이 타일보다 넓고 높이에는 들어가면 라벨 그룹(`g.apexcharts-data-labels`)을 세로로 눕힌다. `formatter`는 타일 크기를 모른다. `plotOptions.treemap.dataLabels.format: 'truncate'`도 세로 방향을 고르고 배열 라벨을 한 줄로 합친다. 시장 분석은 눕힌 라벨만 CSS로 숨긴다(2026-11-02, `Treemap.js` `rotateToFitLabel`).
  - 버블 차트: 버블 테두리 색은 `stroke.colors`가 아니라 `markers.strokeColors`를 따른다(기본 흰색). 계열마다 점이 하나면 Apex가 첫 점을 선 연결용으로 한 번 더 넘겨 `dataLabels.formatter`가 `dataPointIndex` 1로도 불리고, 그 라벨은 차트 위쪽 고정 위치에 그려진다. `dataPointIndex === 0`일 때만 라벨을 준다(2026-11-02, `DataLabels.js` 「a small hack」·브라우저 관측).
  - 누적 수익률 결과 차트(백테스트·포트폴리오 상세)는 같은 옵션 빌더 `buildResultChartOptions`를 쓴다. 버블 차트 축은 5%p(40% 초과 10%p) 단위 정수 눈금이다(`riskBubbleModel.ts`).
