# 01. 매니저 브리프 — L-1 그 외 낮음

- 작성: manager / 2026-10-21
- 진행 방식: 이전 작업과 같다(기획 생략). 이번에는 사용자 지시에 따라 **기존 designer `a3ca959e719acd38d`(M-4 담당)에게 SendMessage로 이어서 맡긴다**.
- 기준 커밋: `13491d2`(M-4 종료)
- 사용자가 정한 순서 M-3 → M-4 → L-1의 마지막 항목이다.

## home.md L-1 원문 (172~176행)

1. 로딩 시 `p-12` 스피너 박스가 3곳(`PortfolioList`, `TrendList`, `BenchmarkCharts`)에 복제되어 있다. `LineChart` 폴백은 별도 텍스트다. 공용 스켈레톤으로 통일한다.
2. `CustomSpinner`에 크기 기본값이 없다. 기본 `size-6`을 제안한다.
3. 사이드바 키보드 포커스 링이 검정 배경에서 보이는지 확인이 필요하다(*추정*).

## 코드로 확인한 현재 상태 (2026-10-21, 브라우저 미확인)

| # | 항목 | home.md | 코드 실제 | 판정 |
|---|---|---|---|---|
| 1 | Home 스피너 박스 3곳 | 복제되어 있다 | **이미 모두 사라졌다.** `src/components/home/`에는 `CustomSpinner`·`animate-spin`·`p-12`가 0건이다(grep). BenchmarkCharts는 H-3에서, PortfolioList는 H-4에서(로딩 막대), TrendList는 M-2에서(스켈레톤 5장) 각각 형식을 정했다 | **대부분 해결** |
| 2 | 공용 스켈레톤 | 하나로 통일 | Home의 세 카드는 높이와 모양이 서로 다른 스켈레톤을 쓴다. 각 형식은 승인된 결정(H-3·H-4·M-2)이다. 공통점은 `role="status"`, `bg-muted animate-pulse`다. 컴포넌트로 묶을지는 결정 지점이다 | 결정 지점 |
| 3 | 차트 폴백 텍스트 | `LineChart` 폴백 | `lineChart.tsx` 47~49행과 `pieChart.tsx` 15~17행이 "차트 로딩 중..." 텍스트 폴백이다. `animate-pulse bg-muted h-64 rounded` 형식이다. `LineChart`는 Home 외에 `portfolioMetrics`와 `portfolio/$id`에서도 쓴다. H-3에서는 `lineChart.tsx`를 바꾸지 않는 것을 원칙으로 했다(Home 래퍼가 높이를 정함) | 남음(Home 밖 영향) |
| 4 | `CustomSpinner` 크기 | 기본 크기 없음 | 그대로다(`customSpinner.tsx` 11행: `animate-spin rounded-full border-2 border-muted border-t-foreground`, 크기 없음). 남은 사용처는 2곳이다. `login.tsx` 56행은 `size-8`을 지정한다. `portfolioMetrics.tsx` 275행은 `my-6`만 있어 크기가 없다(H-4 측정과 같은 4×4px일 가능성, *추정*) | 남음 |
| 5 | 사이드바 포커스 링 | 미확인 | `gnb.tsx`의 네비 `Link`(71~93행), 로고 링크(55행), 로그아웃 `Button`(`ghost`, 99행)에 사이드바 전용 포커스 스타일이 없다. 전역 규칙은 `* { outline-ring/50 }`(`styles.css` 211행)뿐이다. `--ring` #494fdf에 50% 투명도를 검정 사이드바 위에 올린 셈이다. Button 기본 `focus-visible:ring-ring/50`도 같은 색이다. `--sidebar-ring` 토큰(76행)은 정의만 있고 이 파일에서 쓰지 않는다. 브라우저가 링크에 기본 `outline: auto`를 그릴 때 이 색을 따르는지는 *가설*이다 | **차이 A (확인 필요)** |
| 6 | 접힌 사이드바 툴팁 | (언급 없음) | 접힌 상태에서 네비 라벨은 `CustomTooltip`(마우스 전용)과 `sr-only`로 제공된다. 스크린리더 이름은 있다. 키보드 포커스로 툴팁이 열리지 않는 것은 H-2와 같은 구조다 | 참고 |

## 범위 제안

- 포함
  - `CustomSpinner` 기본 크기와 그 영향(사용처 2곳)
  - 사이드바(데스크톱과 모바일 드로어)의 키보드 포커스 표시
  - 차트 폴백(`lineChart.tsx`·`pieChart.tsx`)을 Home 스켈레톤 형식과 맞출지
  - Home 스켈레톤을 공용 컴포넌트로 묶을지
- 이미 정한 규칙
  - H-3: 벤치마크는 래퍼가 높이를 정함
  - H-4: 내 포트폴리오 로딩 막대, 125px
  - M-2: TrendList 스켈레톤 5장
  - M-3: 목록
  - research 「스타일 시스템」의 토큰만 사용, 새 토큰 없음
- 제외: 다른 화면(backtesting, portfolio, market)의 로딩 구조 재설계

## designer 위임 (SendMessage, 요지)

- 결정 지점
  - (a) 공용 스켈레톤 컴포넌트 도입 여부. 승인된 높이와 형식을 바꾸지 않는 범위에서만 검토한다.
  - (b) 차트 폴백 통일 여부와 Home 밖 화면에 미칠 영향
  - (c) `CustomSpinner` 기본 크기. `twMerge`로 덮어쓰기가 가능한지 확인한다.
  - (d) 사이드바 포커스 링의 색과 두께. `--sidebar-ring`을 쓰는 안 등. 대비를 계산값으로 낸다.
  - (e) 그 외
- 산출물: `02-designer.md`에 짧은 명세, 체크리스트(800px·375px 포함, 회귀 G), 파일 단위 작업 목록, 멈춤 조건을 담는다.
