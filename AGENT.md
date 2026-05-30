# CLAUDE.md

---

작업 시 다음 지시사항을 따라야합니다.

- 해당 파일을 전체 작업에 참조할 것.
- 이하 문서에서 @@으로 시작하는 텍스트는 사용자가 추가한 주석. 주석을 참고해 문서를 건드리게 되면 주석은 삭제할 것.
- 모든 작업은 코드베이스를 분석한 reasearch.md를 기반으로 하며 특정 폴더나 기능을 깊이있게 이해하는 작업을 수행한다면 반드시 결과를 research.md에 정리/수정해야함
- 모든 구현 전 plan.md를 작성해야 하며 사용자의 plan.md 검토 후 허가없이 코딩을 시도하지 말 것
- 구현 허가 후 모델은 세부 작업 목록 task.md를 작성 후 진행 상황을 추적할 것
- 완료된 작업은 done.md로 옮겨 task.md가 비대해져 토큰에 문제가 생기는 것을 방지할 것
- 모든 단계는 한번에 구현되는 것이 아니라 단계적으로 실행되고 의사소통 될 것
- 편집하는 모든 md파일을 간결하게 유지하려 노력할 것

## 프로젝트 개요

ETF 포트폴리오 백테스팅 및 AI 분석 플랫폼. 사용자가 ETF 자산으로 포트폴리오를 구성하고, 과거 데이터 기반 백테스팅을 실행한 뒤 성과 지표를 시각화하고 AI 인사이트를 얻는 서비스.

**핵심 플로우**

1. 로그인 — 게스트(24시간 임시 계정) 또는 이메일/Google OAuth
2. 대시보드 — 저장된 포트폴리오 목록, 벤치마크 차트, 트렌드
3. 포트폴리오 관리 — 포트폴리오 생성/수정/삭제, 상세 조회, AI 분석 패널
4. 백테스팅 — ETF 자산 추가 + 가중치 설정 → 날짜/리밸런싱 빈도 설정 → 월별 수익률 시뮬레이션 → 메트릭(CAGR, MDD, 변동성, Sharpe) 계산 → 결과 저장
5. 시장 분석 — 미국 주식 시가총액 순위, 히트맵, 트리맵, 거래량 트렌드

## 참조문서(/docs)

- research.md - 코드베이스 지식 컨텍스트
- plan.md - 상세 구현 계획 문서
- task.md - 수행 업무 추적 문서
- done.md - 완료 업무 아카이빙(완료로 인한 task.md에서 추적 중단된 업무)
- rules.md - 작업 규칙 및 회고 (plan.md 작성 전 반드시 참조)

## 사용기술

**프레임워크 & 런타임**
- TanStack Start (SSR 프레임워크, Nitro 기반)
- TanStack Router (파일 기반 라우팅)
- React 19 / TypeScript 6
- Vite 8

**UI & 스타일**
- Tailwind CSS v4
- Radix UI (shadcn 컴포넌트)
- Base UI (`@base-ui/react`)
- lucide-react (아이콘)
- ApexCharts + react-apexcharts (차트)
- Sonner (Toast 알림)
- react-day-picker (날짜 선택)

**데이터 & 상태 관리**
- Prisma 7 + `@prisma/adapter-pg` (PostgreSQL ORM)
- TanStack Query v5 (서버 상태, SSR hydration)
- Zustand (클라이언트 상태) — Next 프로젝트에서 이관 예정

**인증**
- Better Auth v1.5 (이메일/패스워드 + Google OAuth + 게스트 모드)

**AI**
- `@google/genai` v2 (Google Gemini — 포트폴리오 분석, AI 채팅)

**외부 데이터**
- `@supabase/supabase-js` (PostgreSQL 호스팅)
- `pg` (직접 PostgreSQL 연결)

**폼 & 검증**
- react-hook-form + `@hookform/resolvers`
- Zod v4

**유틸리티**
- date-fns v4
- clsx, tailwind-merge, class-variance-authority
