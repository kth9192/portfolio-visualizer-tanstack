# 현재 작업 계획

> 기술 제약은 `research.md`, 재발 방지 기록은 `rules.md`, 제품 방향은 `product.md`, 완료 경위는 `done.md`.
>
> **불변 제약** — 새 컴포넌트는 `research.md` 「스타일 시스템」을 따른다. `nitro` 플러그인은 빌드에서만 켠다(dev 금지).

## 읽기와 갱신

- **에이전트의 제안·문서 기록은 사용자 합의의 증거가 아니다.** 여기 적혀 있다는 이유로 승인된 범위로 취급하지 않는다. 승인 근거가 불명확하면 실행 전에 확인한다.
- **승인은 제시한 범위까지만 적용한다.** 「진행해」를 관련 항목 전체의 재설계 허가로 넓히지 않는다. 대기 항목은 착수 신호가 아니다.
- 사용자가 합의를 정정하면 그 설명을 우선한다. 과거 계획으로 반박하지 않는다.
- 진행 상태·확인된 사실 오류는 갱신한다. **범위·우선순위·착수 조건의 변경은 사용자 동의 후** 반영한다.
- 끝난 항목은 즉시 지운다. 재현 불가능한 관측·기각 근거만 `done.md`로 옮긴다.

## 열린 작업

### 첫 운영 배포 전 보안·개인정보 (2026-11-11 점검, 운영 배포 없음)

순서 제안: 1 → 2 → 3·4·5 → 6 → master 병합·배포. 아래 항목 중 사용자가 정한 것은 아직 없다.

1. **RLS 정리(가장 급함)** — 운영 DB 조회(2026-11-11 `pg_policies`·`has_table_privilege`): `portfolios`·`portfolio_settings`·`portfolio_assets`·`portfolio_metrics`와 ETF·시장 테이블 9개에 정책 `admin`(`ALL`, 역할 `public`, 조건 `true`)이 있고 `anon`이 SELECT 권한을 가진다. Supabase URL과 anon 키만 있으면 PostgREST로 모든 포트폴리오를 읽고·쓰고·지울 수 있다. 앱은 Prisma 직결이라 이 정책이 필요 없다. **막힘**: `portfolio-visualizer-batch`가 `SUPABASE_KEY`(GitHub Secrets)로 쓰는데 anon 키면 정책 삭제 시 배치가 멈춘다 — 키 종류를 사용자가 먼저 확인한다. cap-tracker의 쓰기 경로는 확인하지 못했다. `account`·`verification`은 RLS 꺼짐이지만 `anon` 권한이 없다.
2. **Vercel 환경변수** — `BETTER_AUTH_SECRET`(코드에서 읽지 않지만 better-auth가 환경변수에서 직접 읽는다. 없을 때 운영 동작은 확인하지 않음. 새 무작위 값), `BETTER_AUTH_URL`(운영 도메인, `trustedOrigins`가 된다), `DATABASE_URL`, `GEMINI_API_KEY`, `AI_DAILY_LIMIT=400`(없으면 AI 분석이 설정 오류로 막힌다. 구현·실측은 `done.md` 「[AI 일일 상한](done.md#ai-daily-limit)」).
3. **이메일 가입 막기** — 가입 화면은 없지만 `emailAndPassword.enabled: true`라 `POST /api/auth/sign-up/email`로 게스트가 아닌 계정을 만들 수 있고, pg_cron 삭제 대상(`isGuest`)이 아니어서 남는다. 게스트 생성은 `auth.api` 직접 호출이라 HTTP 경로를 막아도 영향이 없을 것으로 본다(*가설*, 확인 필요). 게스트 생성은 가입 → `isGuest` 기록 → 로그인 순서라 중간 실패 시 일반 계정이 남는 틈도 있다.
4. **호출 제한** — better-auth rate limit 저장소가 메모리라 Vercel 여러 인스턴스에서는 효과가 약할 것으로 본다(*가설*). ETF·시장·백테스트 서버 함수는 세션 검사가 없다(공개 데이터, DB 부하만 해당). 받아들일지 사용자가 정한다.
5. **보안 헤더** — CSP·`X-Frame-Options`·`Referrer-Policy`를 붙이는 곳이 없다(`vite.config.ts`·`entry-server.ts`·`__root.tsx` 확인).
6. **개인정보 처리방침 페이지** — 담을 것: 수집 항목(세션 쿠키, `session.userAgent`, 포트폴리오, AI 분석 결과), 보관(게스트 24~48시간 뒤 삭제), 제3자 전송(Gemini — 무료 등급의 입력 활용 조건은 약관 원문 미확인, Vercel·Supabase와 서버 지역), 쿠키(로그인 유지용 필수만), 연락처·삭제 요청. 법적 공개 의무 여부는 확인하지 않았다.

이전 작업 기록: 1~11번의 검증·관측은 `done.md` 「[lib 정리·데이터 결함 수정](done.md#fixes-1021)」, 6번은 「[게스트 만료 정리](done.md#guest-expiry)」, AI 분석 재연결은 「[AI 분석 재연결](done.md#ai-analysis)」.

## 📦 보류 (착수 미정)

방향은 `product.md` 「확장 방향」. 아래는 기존 설계에서 남길 의존 관계와 결정만이다.

- **AI 후속 질문**(사용자 결정 2026-11-10, 보류): 질문은 분석보다 자주 나와 Gemini 무료 등급 하루 한도(RPD 500, 상한 400)를 빨리 써 남의 분석까지 막을 수 있다. 운영 배포 뒤 `ai_daily_usage`로 하루 분석 수를 보거나 유료로 전환할 때 다시 결정한다. 그때 정할 것: 대화 저장(화면만 / DB 테이블), 상한 나누기(분석과 공유 / 질문 몫 따로), 질문 제한(분석당·사용자당). 재료(`buildContext`·저장 분석·스트리밍·카운터)는 이미 있다.
- 게스트 생성 제한(IP별)은 일일 상한 뒤 필요할 때. 필요하면 앱에 IP를 저장하지 않는 Vercel 방화벽 규칙부터 본다(세션 IP 저장은 2026-11-10에 껐다, `research.md` 「인증」).
