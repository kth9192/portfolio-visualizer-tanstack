# CLAUDE.md

---

## 작업 규약 (필수 — 권고가 아닌 강제 규칙)

이 파일은 전체 작업에 항상 적용된다. 아래 규칙을 위반하게 되는 상황이면 **작업을 멈추고 사용자에게 먼저 확인한다.**

1. **rules.md 우선 참조**: 코드/문서 작업 전 `rules.md`(작업 규칙·회고)를 먼저 읽는다. 우선순위는 `사용자 직접 지시 > rules.md > 기존 관행`.
2. **research.md 기반**: 모든 작업은 `research.md`(코드베이스 지식)를 근거로 한다. 특정 폴더/기능을 깊이 분석했다면 그 결과를 **반드시** `research.md`에 반영한다.
3. **plan 게이트 (하드 게이트)**: `src/**` 코드 수정 전 반드시 `plan.md`를 작성하고 **사용자 승인을 받는다.** 승인 없이 구현하지 않는다. plan이 없거나 모호하면 코딩 대신 plan 작성·질문을 먼저 한다.
4. **task 추적**: 구현 승인 후 `task.md`에 세부 작업으로 분해하고 진행 상태를 갱신한다.
5. **done 이전**: 완료 작업은 `done.md`로 옮겨 `task.md` 비대화를 막는다. done에는 결정·이탈점·코드 링크만 남기고 파일 나열은 git에 맡긴다.
6. **1항목 1위치**: 한 작업은 plan/task/done 중 한 곳에만 둔다. 규칙은 rules.md, 지식은 research.md — 작업 문서에 섞지 않는다.
7. **단계적 실행**: 한 번에 전부 구현하지 말고 단계별로 실행·의사소통한다.
8. **md 간결성**: 편집하는 모든 md는 간결하게 유지한다.
9. **사용자 주석(`@@`)**: `@@`로 시작하는 텍스트는 사용자 주석이다. 그 부분을 건드리는 편집을 하면 해당 주석은 삭제한다.

> **직접 명령 예외**: 사용자가 특정 턴에서 직접 지시하면 그 지시를 우선 실행한다. 단, 그 작업으로 plan/task/done/rules 상태가 바뀌면 종료 전 위 규약대로 문서를 동기화한다.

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
