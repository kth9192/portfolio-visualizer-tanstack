# 02. designer 명세 — L-1 그 외 낮음

- 작성: designer / 2026-10-21 / 기준 커밋 `13491d2`(M-4 종료)
- 표시: (코드 확인) / (추정) / (가설) / (계산값)
- 근거: `docs/design/home.md` L-1(172~176행), `01-manager-brief.md`

## 1. 요약

1. 사이드바 포커스는 **현재 거의 안 보인다**. 포커스 링 색이 `--ring/50`뿐이고(계산값 대비 1.61:1) 사이드바 전용 스타일이 없다. 흰색(`sidebar-foreground`) 2px 링으로 바꾸길 추천한다(대비 21:1).
2. `CustomSpinner`는 크기가 없어 portfolioMetrics에서 4×4px로 그려진다(코드 확인 + 계산). 기본 `size-6`을 넣어도 login의 `size-8`이 이긴다.
3. Home 스켈레톤 공용 컴포넌트는 만들지 않길 추천한다(세 형식이 달라 얻는 것이 적고 승인된 형식 회귀 위험). 대신 H-3 벤치마크 스켈레톤에 빠진 `motion-reduce:animate-none` 한 줄만 맞춘다. 차트 폴백은 Home 형식(`role="status"` + sr-only)으로 맞추길 추천한다.

## 2. 코드로 확인한 현재 상태

| 항목 | 사실 |
|---|---|
| Home 스피너 박스 | `src/components/home/`에 `CustomSpinner`·`p-12` 없음(매니저 grep). Home 로딩은 승인된 세 형식: `portfolioList.tsx` 43~48행(`role="status"`, `h-10 w-full max-w-md rounded-lg bg-muted animate-pulse motion-reduce:animate-none` + sr-only), `trendList.tsx` 191~198행(`role="status"` 컨테이너, 카드 5장 `h-36`), `benchmarkCharts.tsx` 313~320행(`role="status" h-full w-full rounded-lg bg-muted animate-pulse` + sr-only, 래퍼 `h-96 md:h-[28rem]`) |
| 불일치 | `benchmarkCharts.tsx` 315행에만 `motion-reduce:animate-none`이 없다(코드 확인). 다른 둘은 있다 |
| 차트 폴백 | `lineChart.tsx` 47~49행, `pieChart.tsx` 15~17행 동일: `<div className="animate-pulse bg-muted h-64 rounded">차트 로딩 중...</div>`. `role` 없음, `motion-reduce` 없음, 반경 `rounded`(4px)라 Home의 `rounded-lg`와 다름. `Suspense` 폴백이라 `react-apexcharts` 동적 import 중에만 보인다 |
| 폴백 사용처 | `LineChart`: `benchmarkCharts.tsx` 348행(래퍼 h-96), `portfolioMetrics.tsx` 285행(차트 height 400), `portfolio/$id.tsx` 396행(`containerClass="w-full h-80"`, 부모 `CardContent`). `PieChart`: `portfolioBuilder.tsx` 248행(부모 `h-40`, `containerClass="h-80"`) |
| `CustomSpinner` | `customSpinner.tsx` 11~14행 `twMerge('animate-spin rounded-full border-2 border-muted border-t-foreground', className)`. 크기·`role` 없음. 사용처: `login.tsx` 56행 `size-8`, `portfolioMetrics.tsx` 275행 `" my-6"` |
| 사이드바 포커스 | `gnb.tsx` 로고 링크 55행·모바일 로고 167행·네비 링크 71~93행: 포커스 클래스 없음. 아이콘 버튼(토글·로그아웃·메뉴 열기·닫기)은 `Button`의 `focus-visible:ring-2 focus-visible:ring-ring/50`(`ui/button.tsx` 9행)을 그대로 쓴다. `styles.css` 211행 `* { @apply border-border outline-ring/50 }`은 outline 색만 지정. `--sidebar-ring: #494fdf`(76행)는 정의만 있고 `gnb.tsx`에서 안 쓴다. 사이드바 배경 `#000000`(69행), 활성·hover `#16181a`(73행) |
| `cn` | `Button`은 `cn`(twMerge)을 쓴다(`button.tsx` 55행)라 호출부 `className`의 `focus-visible:ring-*` 색이 기본값을 덮는다 |

## 3. 대비 계산 (계산값, WCAG 상대 휘도)

| 색 | 휘도 L | 대비 vs `#000000`(L=0) | 대비 vs `#16181a`(L≈0.0090) |
|---|---|---|---|
| `#ffffff`(`sidebar-foreground`) | 1.000 | **21.0:1** | **17.8:1** |
| `#494fdf`(`--sidebar-ring`, `--ring`) 100% | 0.1234 | **3.47:1** | **2.94:1** |
| `#494fdf` 50% 투명도를 검정 위에 합성(현재 `ring-ring/50`·`outline-ring/50`) ≈ `#25286f` | 0.0303 | **1.61:1** | 1.36:1 |

해석
- 현재 링은 1.61:1이라 WCAG 1.4.11(비텍스트 3:1) 미달이다(2.4.7 포커스가 보이는지에도 취약). 단 브라우저 기본 `outline: auto`가 링크에서 이중 색 링을 그리는지는 환경 의존이라 (가설). 이 명세는 계산값을 근거로 삼고 브라우저 스크린샷(체크 F1)으로 확인한다.
- 링 `#494fdf`는 검정 위 3.47:1로 통과하지만 활성·hover 배경 `#16181a`와 맞닿으면 2.94:1로 미달이다. 링이 요소 바깥에 있어 이웃이 검정이면 3.47:1이지만 여유가 작다.
- 흰색은 두 배경 모두 17:1 이상이라 여유가 충분하다.

## 4. 결정 지점

결정은 사용자 몫이다.

### 4.1 (a) Home 스켈레톤 공용 컴포넌트

| 안 | 내용 | 장점 | 단점·회귀 범위 |
|---|---|---|---|
| **a1(추천)** | 만들지 않는다. `benchmarkCharts.tsx` 315행에 `motion-reduce:animate-none`만 추가 | 승인된 H-3·H-4·M-2 형식 diff 최소. 세 형식은 높이·모양·`role` 위치가 다르다(막대 1개, 카드 5장, 전체 채움) | 코드 중복은 클래스 4개 정도로 남음 |
| a2 | `src/components/ui/`가 아닌 `src/components/skeleton/…`에 공용 `SkeletonBlock` 신설, Home 3파일 교체 | 클래스 한 곳 관리 | 파일 +1, Home 3파일 수정. 승인된 높이(125px·144px·래퍼)를 건드릴 위험. 사용처가 3곳뿐이라 이득이 작음 |

추천 이유: 중복 제거보다 승인된 로딩 높이 회귀 위험이 크다. a1의 한 줄은 높이·형식을 바꾸지 않는다.

### 4.2 (b) 차트 폴백

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| b1 | 텍스트 유지 | 변경 없음 | `role` 없어 스크린리더에 상태 안 알림, 모션 감소 설정 무시, Home 형식과 다름 |
| **b2(추천)** | `<div role="status" className="h-64 rounded-lg bg-muted animate-pulse motion-reduce:animate-none"><span className="sr-only">차트를 불러오는 중입니다</span></div>` | Home 형식과 같음. 화면에서 보이던 텍스트는 사라지지만 막대가 대신 로딩을 알림 | Home 밖 3개 화면의 폴백 모양이 바뀜(아래) |

높이: `h-64`(256px)는 유지한다. 폴백은 `Suspense` 폴백이라 차트 자체의 컨테이너 클래스 밖에 있고(코드 확인), 부모 높이는 사용처마다 다르다.

| 사용처 | 부모 높이 | `h-64` 충돌 |
|---|---|---|
| `benchmarkCharts.tsx` | 래퍼 `h-96`(384)·`md:h-[28rem]`(448) | 폴백 256 < 래퍼. 래퍼가 높이를 정하므로 이동량만 생김. H-3 승인 영역이라 폴백 높이는 건드리지 않는다. Home의 승인된 스켈레톤(`benchmarkLoading`)이 먼저 뜨고 이 폴백은 짧은 구간(동적 import)에만 보인다(추정) |
| `portfolioMetrics.tsx` 285행 | 높이 지정 없음(차트 400) | 256 → 400으로 커짐(기존과 동일한 이동) |
| `portfolio/$id.tsx` 396행 | `CardContent`(차트 `h-80`=320) | 256 → 320 |
| `portfolioBuilder.tsx` 248행 | `h-40`(160) 래퍼 | 폴백 256이 래퍼를 넘침(기존 문제와 동일, 이번에 악화되지 않음). 바꾸지 않는다 |

모든 Home 밖 화면에서 폴백 높이는 변하지 않는다(`h-64` 유지). 모양(`rounded`→`rounded-lg`, 텍스트 제거)과 접근성만 바뀐다.

### 4.3 (c) `CustomSpinner`

`twMerge('animate-spin rounded-full border-2 border-muted border-t-foreground size-6', className)`로 기본값을 **앞쪽 문자열**에 두면 호출부의 `size-8`이 이긴다(`tailwind-merge`는 뒤의 충돌 클래스를 남긴다. 같은 `size-*` 그룹. 코드 확인은 순서뿐이고 라이브러리 동작은 (가설)이라 체크 S3에서 `getBoundingClientRect`로 확인).

| 사용처 | 현재(추정·계산값) | 변경 후 |
|---|---|---|
| `login.tsx` 56행 `size-8` | 32×32 | 32×32(불변) |
| `portfolioMetrics.tsx` 275행 `my-6` | 크기 클래스가 없어 내용이 없는 `div`에 `border-2`만 있으므로 4×4px(계산값, H-4 측정과 같은 이유) | 24×24. 카드 높이는 약 100 → 120px(48 패딩 + 48 마진 + 스피너, 계산값). 백테스트 실행 중 카드가 20px 커진다 |

접근성(추천): `role="status"`와 `<span className="sr-only">{label}</span>`을 넣는다. `label` 기본값 `불러오는 중입니다`(선택 prop). 이유: 현재 스피너는 스크린리더에 아무 알림이 없다. 코드: `<div role="status" className={…}><span className="sr-only">불러오는 중입니다</span></div>`(span이 `sr-only`라 시각 변화 없음, 28px 이내 불변). 호출부 변경 없음. `motion-reduce:animate-none`은 넣지 않는다(정지한 링은 진행을 전달하지 못함. 사용자가 원하면 결정).

### 4.4 (d) 사이드바 포커스

| 안 | 클래스 | 대비 | 비고 |
|---|---|---|---|
| d0 | 변경 없음 | 1.61:1(미달) | |
| d1 | `outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar` | 검정 오프셋 위 3.47:1(통과, 여유 작음) | 기존 `--sidebar-ring` 사용, 파란색이 이 서비스 강조색과 일치 |
| **d2(추천)** | `outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground` | 21:1 / 17.8:1 | 오프셋 없음. 활성·hover 배경 위에서도 안전. 정의 새 토큰 없음(`sidebar-foreground`는 기존) |

대상과 줄(d2 기준, 공통 문자열 `FOCUS_RING`을 파일 상단 상수로 두고 쓴다):

| 대상 | 파일·줄 | 전 | 후 |
|---|---|---|---|
| 데스크톱 로고 링크 | `gnb.tsx` 55~58행 `className` | `text-sm font-semibold text-sidebar-foreground tracking-tight truncate` | 앞에 `rounded-sm`, 뒤에 `outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground` 추가 |
| 모바일 상단 로고 링크 | 167행 | `text-sm font-semibold tracking-tight truncate` | 같은 클래스 추가 |
| 네비 링크 | 74~83행 `twMerge` 첫 문자열 | `'relative flex h-11 … transition-colors'` | 같은 문자열 뒤에 `outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground` 추가(`rounded-lg`는 이미 있음) |
| 로그아웃 | 96~103행 `Button className` | `mt-auto text-… hover:bg-sidebar-accent` | `focus-visible:ring-sidebar-foreground` 추가(Button 기본 `ring-ring/50`을 `cn`이 덮음) |
| 사이드바 토글 | 135·149행 `ICON_BUTTON_CLASS`(상수) | `'shrink-0 hover:bg-sidebar-accent …'` | 같은 상수에 `focus-visible:ring-sidebar-foreground` 추가. 모바일 메뉴 열기·닫기 버튼도 같은 상수라 함께 해결 |
| 모바일 드로어 | 같은 `SidebarBody`·`ICON_BUTTON_CLASS` 사용 | 같음 | 위 변경으로 함께 반영. `DialogPrimitive.Content`는 이미 `outline-none`이라 컨테이너에는 링이 없다(정상) |

`ring-sidebar-foreground`는 `--color-sidebar-foreground`(`styles.css` 136행)로 정의되어 있다(코드 확인). d1을 고르면 위 `ring-sidebar-foreground`를 `ring-sidebar-ring ring-offset-2 ring-offset-sidebar`로 바꿔 읽는다.

전역 규칙과의 관계: `* { outline-ring/50 }`은 outline 색만 정한다. 위 요소는 `outline-none`으로 outline을 끄고 `ring`(box-shadow)을 쓰므로 충돌하지 않는다. 전역 규칙과 다른 화면은 바꾸지 않는다. 링은 요소 바깥으로 2px 번진다. 네비 링크는 `nav px-2`(8px) 안이라 잘리지 않는다(추정). 사이드바 접힌 상태(`w-16`)의 링크 `px-0`도 `h-11` 정사각에 가까워 링이 보인다(체크 F2).

접힌 사이드바 툴팁이 키보드 포커스로 열리지 않는 것(H-2 구조)은 `sr-only` 라벨로 이름이 있으므로 이번에는 다루지 않는다(추가 제안).

### 4.5 (e) 그 외

- `lineChart.tsx`·`pieChart.tsx`의 폴백이 거의 같은 코드다. 공용 폴백 컴포넌트는 만들지 않는다(두 곳뿐).

## 5. 변경 내용 표 (추천안: a1·b2·c·d2)

| # | 파일 | 위치 | 전 | 후 |
|---|---|---|---|---|
| 1 | `src/components/home/benchmarkCharts.tsx` | 315행 | `className="h-full w-full rounded-lg bg-muted animate-pulse"` | 뒤에 ` motion-reduce:animate-none` 추가(그 외 불변) |
| 2 | `src/components/chart/lineChart.tsx` | 46~50행 폴백 | `<div className="animate-pulse bg-muted h-64 rounded">차트 로딩 중...</div>` | `<div role="status" className="h-64 rounded-lg bg-muted animate-pulse motion-reduce:animate-none"><span className="sr-only">차트를 불러오는 중입니다</span></div>` |
| 3 | `src/components/chart/pieChart.tsx` | 14~18행 폴백 | 위와 같음 | 2번과 같은 JSX |
| 4 | `src/components/spinner/customSpinner.tsx` | 8~14행 | `<div className={twMerge('animate-spin … border-t-foreground', className)} />` | `<div role="status" className={twMerge('animate-spin rounded-full border-2 border-muted border-t-foreground size-6', className)}><span className="sr-only">불러오는 중입니다</span></div>` |
| 5 | `src/components/gnb.tsx` | 4.4절 표 | 포커스 클래스 없음 | `outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground` 등 |

`ui/*`, `styles.css`, `portfolioMetrics.tsx`, `login.tsx`는 바꾸지 않는다. 무채색 하드코딩·`style={{}}` 없음. 자식 `div` 안에 `span`이 들어가도 `border` 링 스피너 모양은 변하지 않는다(sr-only는 절대 위치. 가설, 체크 S2에서 확인).

## 6. 검증 체크리스트

판정은 (c)를 그대로 만족하면 통과. 추천안 기준이며 다른 안은 해당 행을 바꿔 읽는다. 브라우저는 Windows 데스크톱 Chrome.

### 6.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| F1 | 사이드바 포커스가 데스크톱에서 보인다 | 800px 이상, `/`에서 Tab 반복. 로고·Home·포트폴리오·시장분석·로그아웃·토글 각각 포커스 스크린샷 | 각 요소에 흰색 2px 링이 보이고 검정 배경과 구분됨. 스크린샷 6장 |
| F2 | 접힌 사이드바에서도 링이 잘리지 않는다 | 토글로 접은 뒤 Tab | 네비 아이콘 링크 링 4면이 모두 보임(잘림 없음) |
| F3 | 활성 항목(`bg-sidebar-accent`) 위 링 | 활성 페이지 링크에 Tab | 링이 보임(흰색 vs `#16181a` 17.8:1) |
| F4 | 모바일 드로어 | 375px, "메뉴 열기" Tab/Enter, 드로어 안에서 Tab | 로고·닫기·네비 3개·로그아웃 순서(DOM 순서, 첫 포커스는 닫기)로 포커스 링 보임(2026-10-21 리뷰 지적으로 정정). 드로어 밖으로 포커스가 나가지 않음(기존 동작). 상단 바의 메뉴 열기·로고 링크 링도 보임 |
| F5 | 계산 대비 확인 | 개발자 도구 Computed에서 링 색 | `box-shadow`에 `rgb(255, 255, 255)` 포함 |
| F6 | 마우스 클릭 시 링 미표시 | 마우스로 네비 링크 클릭 | 링이 안 보임(`focus-visible` 한정) |
| S1 | 차트 폴백 형식 | `lineChart.tsx`·`pieChart.tsx` grep `차트 로딩 중` | 0건. `role="status"` 각 1건, `motion-reduce:animate-none` 각 1건 |
| S2 | 폴백 모양 | DevTools Network에서 Slow 3G·캐시 비활성, `/backtesting` 실행 직후와 `/portfolio/<id>` 새로고침 | 차트 위치에 `h-64`(256px) 회색 펄스 막대, 텍스트 없음. `getBoundingClientRect().height`=256. 막대 안 span 크기 1px 이하(sr-only) |
| S3 | 스피너 크기 | `/login` "게스트로 시작" 후 Slow 3G로 요청 중 `[role=status]` 측정. `/backtesting`에서 실행 중 `[role=status]` 측정 | login 32×32(불변). backtesting 24×24 |
| S4 | 스피너 접근성 | 접근성 트리 | 두 곳 모두 `status`, 이름/텍스트 `불러오는 중입니다` |
| S5 | `prefers-reduced-motion` | DevTools Rendering에서 reduce 에뮬레이션 | 차트 폴백·벤치마크 스켈레톤이 정지함. 스피너는 회전 유지(결정) |
| S6 | Home 로딩 형식 불변 | Slow 3G로 `/` 새로고침, 각 카드 측정 | 내 포트폴리오 카드 높이 125px(H-4), TrendList 스켈레톤 카드 5장 각 144px(M-2, `h-36`), 벤치마크 영역 `h-96`(≤768px) 384px·`md` 448px(H-3). 이전과 동일 |
| S7 | 벤치마크 스켈레톤 | `benchmarkCharts.tsx` grep `animate-pulse` | `motion-reduce:animate-none`이 같은 문자열에 포함, 높이·`role` 불변 |

### 6.2 회귀·공통 (G)

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | Home 컴포넌트 diff 범위 | `git diff -U0 -- src/components/home/` | `benchmarkCharts.tsx` 315행 한 줄 외 hunk 0. `portfolioList.tsx`·`trendList.tsx`·`titleComponent.tsx` diff 0 |
| G2 | `ui/*` diff 0 | `git diff --stat -- src/components/ui/` | 0 |
| G3 | 비대상 diff 0 | `git diff --stat` | `styles.css`, `login.tsx`, `portfolioMetrics.tsx`, `portfolio/$id.tsx`, `portfolioBuilder.tsx`, `lib/`, `interface/`, `vite.config.ts`, `package.json` 모두 0 |
| G4 | 금지 패턴 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G5 | 타입·린트·테스트 | `pnpm check` | 종료 코드 0 |
| G6 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `benchmarkCharts.tsx`, `lineChart.tsx`, `pieChart.tsx`, `customSpinner.tsx`, `gnb.tsx`. 그 외 없음(문서 `docs/design-review/l-1/*`·`docs/design/home.md` 제외) |
| G7 | 기준 커밋 | `git log -1 --format=%h` (작업 시작 전) | `13491d2` |
| G8 | 차트 동작 불변 | `/`·`/backtesting`·`/portfolio/<id>` 차트가 로드 후 이전과 같음 | 옵션·높이 같음(차트 영역 diff 0) |
| G9 | 가로 스크롤 없음 | 375px, `/`와 드로어 열림 | `document.documentElement.scrollWidth <= innerWidth` |
| G10 | `console.*`·`style=` 미추가 | grep 변경 파일 | 신규 0건 |

## 7. 작업 단위와 멈춤 조건

| 작업 | 파일 | 내용 |
|---|---|---|
| W1 | `src/components/gnb.tsx` | 5번(포커스 링) |
| W2 | `src/components/chart/lineChart.tsx` | 2번 |
| W3 | `src/components/chart/pieChart.tsx` | 3번 |
| W4 | `src/components/spinner/customSpinner.tsx` | 4번 |
| W5 | `src/components/home/benchmarkCharts.tsx` | 1번(315행 한 줄) |
| W6(검증) | 코드 변경 없음 | 6절 결과와 스크린샷 첨부 |

파일이 서로 달라 병렬 가능하다.

멈춤 조건
- S3에서 `size-6` 기본값이 login의 `size-8`을 못 이기면(32px가 아니면) 멈추고 보고한다(`twMerge` 순서 문제).
- F2·F4에서 링이 부모 `overflow`로 잘리면 `ring-inset`으로 바꾸지 말고 멈추고 파일·요소를 보고한다.
- S6 높이가 하나라도 달라지면 멈춘다.
- `pnpm check`나 `design-check`가 이번 변경과 무관하게 이미 실패 중이면 전후 결과를 비교해 보고한다.

## 8. 확인 필요 사항

1. 결정 (a) a1 / (b) b2 / (c) 기본 `size-6` + `role="status"` / (d) d2(또는 d1).
2. 스피너에 `motion-reduce:animate-none`을 넣을지(정지 링은 진행을 못 전함, 추천은 넣지 않음).
3. 접힌 사이드바 툴팁이 키보드 포커스로도 열리게 할지(별도 작업, `CustomTooltip` 구조 변경).

## 9. home.md L-1 갱신 문장

구현·검증 통과 후 적용한다.

| 위치 | 전 | 후(안) |
|---|---|---|
| L-1 1번 | `로딩 시 p-12 스피너 박스가 3곳(…)에 복제되어 있고 LineChart 폴백은 별도 텍스트다. 공용 스켈레톤으로 통일(DRY). 낮음.` | `(해결: decisions.md 2026-10-21 L-1) Home의 스피너 박스는 H-3·H-4·M-2에서 이미 스켈레톤으로 바뀌었다. 공용 컴포넌트는 만들지 않고, 차트 폴백(lineChart·pieChart)을 role="status" + sr-only + animate-pulse motion-reduce:animate-none 형식으로 맞췄다.` |
| L-1 2번 | `CustomSpinner에 크기 기본값이 없다(size-* 미지정). …기본 size-6 제안. 낮음.` | `(해결: decisions.md 2026-10-21 L-1) CustomSpinner 기본 size-6, role="status" + sr-only 문구. login은 size-8로 덮어쓴다.` |
| L-1 3번 | `사이드바 활성 항목 …키보드 포커스 링이 …보이는지 확인 필요(추정, 미확인). 낮음.` | `(해결: decisions.md 2026-10-21 L-1) 기존 링 색은 검정 위 1.61:1이라 미달이었다. 사이드바 링크·버튼에 focus-visible 2px 흰색 링(sidebar-foreground, 대비 21:1)을 적용했다.` |

`decisions.md`에는 결정(a)~(d)와 대비 계산(3절)을 한 항목으로 추가한다. 이 문서 기준으로는 수정하지 않는다.
