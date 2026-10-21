# 02. designer 결과 — M-2 시장 현황 캐러셀 디자인 명세

- 작성: designer / 2026-10-20
- 대상: `src/components/home/trendList.tsx`(헤더·컨테이너·상태), `src/lib/hooks/useHorizontalScroll.ts`(로직), `src/styles.css`(스크롤바 숨김), 순수 함수 신규 파일
- 표시 규칙: (코드 확인) 소스를 읽어 확인 / (계산값) 직접 계산 / (추정) 코드로만 짐작 / (가설) 라이브러리·브라우저 동작 미확인. 브라우저 실측은 하지 않았다.
- designer.md 요약이 낡은 곳: 없음. 이 작업에서 `home.md` M-2의 "버튼을 제목과 같은 줄"은 그대로 따르되, "`styles.css`는 `design-check` 대상 아님"은 일부만 맞다(3절 (a), 코드 확인: css는 서체 검사만 받는다).

## 1. 요약

1. **입력 방식마다 한 가지 방법만 남긴다.** 마우스는 이전/다음 버튼(와 네이티브 Shift+휠), 키보드는 포커스 가능한 컨테이너의 좌우 화살표(와 같은 버튼), 터치는 네이티브 스와이프다. 커스텀 휠 변환과 마우스 드래그는 **제거**한다. 세로 휠은 어떤 경우에도 막지 않는다(`preventDefault` 0건).
2. **페이지 가로 넘침은 `document`가 아니라 `main`으로 판정한다.** `_authenticated.tsx`의 `main`이 `overflow-y-auto`(그래서 x도 auto로 계산됨, 가설)이고 `h-dvh`라, `document.documentElement.scrollWidth`는 거의 항상 통과한다. 의미 있는 값은 `main.scrollWidth - main.clientWidth`다. 이번 판정에 넣되, 실패해도 원인이 TrendList 밖이면 M-2 실패로 보지 않는 규칙을 둔다(10절).
3. **로딩·오류는 H-3·H-4 형식으로.** 로딩은 카드와 같은 크기의 스켈레톤 5장(`role="status"`, `animate-pulse motion-reduce:animate-none`), 오류는 `role="alert"` 카드 + 원문 비노출 + `다시 시도`(`refetch`). 이로써 확인 사항 8의 TrendList 4×4px 스피너 박스가 사라진다.

## 2. 코드로 확인한 현재 상태 (코드 확인)

| 항목 | 현재 | 근거 |
|---|---|---|
| 레이아웃 부모 | `div.flex.flex-col.md:flex-row.h-dvh` > `Gnb` + `main.flex-1.min-w-0.min-h-0.overflow-y-auto` > `PageContainer`(`section.flex.flex-col.w-full.max-w-[1200px].p-4 md:p-6 lg:p-8`) > `TrendList` | `_authenticated.tsx` 18~21행, `pageContainer.tsx` 9행, `index.tsx` 20행 |
| 세로 스크롤 주체 | 문서가 아니라 `main`이다. 세로 휠이 `preventDefault`되면 `main`이 안 움직인다 | 위와 같음, `useHorizontalScroll.ts` 24~28행 |
| `useHorizontalScroll` | `trendList.tsx`에서만 쓴다. 휠·mousemove·mouseup·mouseleave 리스너를 `isDragging`·`dragState`가 바뀔 때마다 다시 단다. `checkScrollability`는 매 렌더 새 함수 | 훅 전체, grep |
| 드래그 | `ol`·컨테이너 모두 `onMouseDown={handleMouseDown}`, `li`는 `stopPropagation` → 카드 위에서 시작 안 됨(차이 A). 컨테이너 전체가 `cursor-grab` + `select-none`이라 **카드 글자를 선택할 수 없다** | `trendList.tsx` 180~181·193·209행 |
| 넘기는 양 | `scrollTo` 기본 320, 카드 간격은 폭+gap(16) = 336(차이 B) | 훅 65행 |
| 끝 판정 | `scrollLeft < scrollWidth - clientWidth`, 허용 오차 없음(차이 C) | 훅 16행 |
| 쿼리 | `useGetTrends`는 `useQuery` 결과를 그대로 돌려주므로 `refetch`·`isFetching`을 쓸 수 있다. `retry: 3`, `refetchOnWindowFocus: false`, `staleTime` 5분 | `useGetTrends.ts` |
| 재시도 시 상태 | `@tanstack/query-core` 5.100.10 reducer: fetch 시작 때 `data === undefined`이면 `status: "pending"`, `error: null`로 되돌린다. 그러면 `isLoading`이 true가 되어 오류 카드에서 `다시 시도`를 누르면 스켈레톤이 보인다 | `node_modules/.pnpm/@tanstack+query-core@5.100.10/.../build/modern/query.js` 412~420행 |
| 오류 + 이전 데이터 | 데이터가 있는 상태에서 백그라운드 갱신이 실패하면 `error`와 `data`가 함께 있다. 현재 코드는 오류가 우선이라 카드를 지운다 | `trendList.tsx` 188행 |
| 모션 선호 | `scrollBy({behavior:'smooth'})`가 `prefers-reduced-motion`을 확인하지 않는다 | 훅 68~71행 |
| `scrollbar-hide` | 정의 0건, 사용처 `trendList.tsx` 180행 1곳 | grep |
| `design-check` | 무채색 정규식·`style={{`는 `.tsx`/`.ts`만, `.css`는 **서체 검사만**. 이 명세의 클래스는 모두 통과 | `design-check.mjs` 53~63행 |
| `Button` | `icon-sm` = `size-9` + svg 기본 `size-3.5`(svg에 `size-*` 클래스가 없을 때). `disabled:opacity-50 disabled:pointer-events-none`만 있고 `aria-disabled` 스타일은 없다 | `button.tsx` 9·30행 |
| 카드 높이 | `li`: `p-4`(32) + `gap-4`(16) + 이름 블록(lg 28 + `min-h-5` 20 = 48) + 가격 블록(lg 28 + sm 20 = 48) + 테두리 2 = 146px, 기준일·비교일 줄이 있으면 +20(+gap-1 4) (계산값) | `trendList.tsx` 203~278행 |
| 빈 데이터 | `dataSource`는 항상 5행(`DEFAULT_TICKERS`)이라 쿼리가 빈 배열이어도 `-` 카드 5장이 나온다. "빈 상태"가 지금은 없다 | `trendList.tsx` 64행 |

## 3. 결정 지점 (안·장단점·추천 — 결정은 사용자 몫)

### (a) 스크롤바 숨김

| 안 | 내용 | 장점 | 단점·위험 |
|---|---|---|---|
| a1 (추천) | `styles.css` 맨 아래(`@layer base` 뒤)에 `@utility scrollbar-hide { scrollbar-width: none; &::-webkit-scrollbar { display: none; } }` 추가. `trendList.tsx`의 기존 클래스 이름 `scrollbar-hide`를 그대로 쓴다 | 이미 쓰는 이름의 누락을 메운다. 추가 줄 4개, 삭제 0. 이후 다른 캐러셀이 재사용 가능. `design-check`는 `.css`에서 서체만 보므로 영향 0 | `styles.css`는 앞선 작업에서 수정 금지였다 — 사용자 승인 필요. `scrollbar-width`는 Firefox 64+, Chrome 121+, Safari 18.2+, `::-webkit-scrollbar`는 그 이전 Chrome·Safari용(둘 다 가설, 버전 기준은 기억에 의존) |
| a2 | `styles.css` 불변. `trendList.tsx`에서 `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`을 직접 쓴다 | 파일 하나로 끝난다. `design-check` 영향 0(색·style 아님) | 이름이 사라져 의도가 덜 드러난다. 재사용 시 복붙. Tailwind v4가 `[&::-webkit-scrollbar]:hidden`을 `display:none`으로 내보내는지는 구현 후 확인(가설) |
| a3 | 숨기지 않고 얇게(`[scrollbar-width:thin]`) 둔다 | 마우스 사용자에게 "더 있음" 단서가 남는다 | 버튼과 이중 조작 표시가 남는다(M-2 문제 그대로). 브라우저마다 두께가 다르다. 제외 권장 |

숨기면 "더 있음" 단서가 사라지므로 **버튼 유지 + 오른쪽 카드가 일부 보이게(375px에서 약 47px, 8절)** 하는 것을 전제로 한다. 추천 a1, 사용자가 `styles.css` 수정을 거부하면 a2(이 경우 작업 단위 3을 건너뛴다).

### (b) 세로 휠 (확인 사항 10)

| 안 | 동작 | 장점 | 단점 |
|---|---|---|---|
| b1 (추천) | 휠 핸들러 **제거**. 세로 휠은 항상 `main`을 스크롤. 가로 이동은 트랙패드 가로 제스처·Shift+휠(네이티브, 가설)·버튼 | 페이지 세로 스크롤이 절대 막히지 않는다. 코드 삭제만으로 된다. 끝에서 "갇힘" 없음 | 일반 마우스에서 Shift를 모르는 사용자는 버튼을 써야 한다(버튼이 항상 보이므로 수용) |
| b2 | Shift+휠일 때만 코드로 가로 변환 | 명시적 | 브라우저가 이미 해 주는 일을 중복(가설). 코드 유지 비용 |
| b3 | 끝에 닿으면 페이지로 통과 | 휠로 둘러보기가 유지된다 | 캐러셀 위에서 세로로 내리려는 사용자가 한 칸씩 가로로 끌려가는 문제가 남는다. 조건 분기·`passive:false` 리스너 유지 |
| b4 | 현행 유지 | 변경 없음 | 페이지 세로 스크롤이 막힌다 — M-2 목표 위반 |

### (c) 마우스 드래그 (차이 A)

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| c1 (추천) | **제거.** `cursor-grab`·`select-none`·`onMouseDown`·`isDragging`·`dragState` 모두 삭제 | 손 모양 커서와 실제 동작이 어긋나는 문제 해소. 카드 글자(가격·종목명)를 선택·복사할 수 있다. 훅에서 전역 리스너 4개가 사라진다. 마우스 사용자의 방법이 "버튼" 하나로 분명해진다 | 마우스로 끌어 넘기는 습관이 있는 사용자는 못 쓴다. 터치·버튼·휠 제스처가 있어 대체 가능 |
| c2 | 유지하되 카드 위에서도 시작. `pointerdown`(mouse만)+`setPointerCapture`, 5px 넘으면 드래그 시작, 드래그 중에만 `select-none`, 드래그 직후 클릭 억제, `scroll-snap`은 드래그 중 해제 | 마우스 직관 | 코드·상태가 늘고, 스냅(f1)과 충돌 처리(드래그 중 mandatory 스냅 해제)가 필요하다. 카드에 클릭 동작이 없어 얻는 것이 작다 |

### (d) 이전/다음 버튼

- 위치: 제목 줄 오른쪽(`justify-between`), 부제는 그 줄 아래 전체 폭. 제목과 같은 줄이라 세로 공간을 쓰지 않고 800px에서 카드 바로 위에 닿는다.
- 크기(추천 d1): `size="icon-sm"`(36×36, Button 체계), 아이콘은 `size-*` 클래스를 주지 않아 기본 `size-3.5`. `className="h-8 w-8"` 덮어쓰기는 삭제. 터치 대상 36px은 WCAG 2.2 최소 24px 이상(44px 권고는 아님, 가설: 권고 수치 기억 의존). d2: `size="icon"`(48px)은 제목 줄 높이(28px)를 키워 부제를 밀므로 비추천.
- 이름: `aria-label="이전 종목"` / `"다음 종목"`(`home.md` 문구), 아이콘 `aria-hidden="true"`, `type="button"`.
- `aria-controls`: 스크롤 컨테이너 `id`(`useId()`)를 가리킨다. 스크린리더 지원은 제한적(가설)이지만 무해하다.

### (i) 끝에 닿았을 때 비활성 방식 (그 외 지점 1)

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| i1 (추천) | `aria-disabled={!can}` + `className="aria-disabled:pointer-events-none aria-disabled:opacity-50"` + 클릭 핸들러가 `!can`이면 무시 | **눌러서 끝에 닿아도 포커스가 버튼에 남는다.** 키보드 사용자가 포커스를 잃고 문서 맨 위부터 다시 탭하지 않는다. 스크린리더는 "사용할 수 없음"으로 읽는다(가설) | 네이티브 `disabled`가 아니라 스타일을 직접 단다 |
| i2 | 네이티브 `disabled` | 단순. 규칙 일치 | 끝에서 포커스된 버튼이 비활성이 되며 포커스가 `body`로 빠진다(가설: 브라우저마다 다름) |

### (e) 넘기는 양 (차이 B)

| 안 | 내용 | 계산(375 / 800) | 평가 |
|---|---|---|---|
| e1 | 카드 1장(폭+gap) | 296 / 336 | 정확하지만 800px에서 2장 보이는 화면에서 한 번에 1장이라 느리다 |
| e2 | 보이는 폭(`clientWidth`) | 343 / 약 688 | 카드가 중간에서 잘린 채 끝난다(스냅과 충돌) |
| e3 (추천) | **한 화면에 온전히 들어가는 카드 수만큼, 최소 1장** | 1장 = 296 / 2장 = 672 | 항상 카드 경계에 맞는다. 큰 화면(1200px 컨테이너 3장)도 비례 |

`n = max(1, floor((clientWidth + gap) / (cardWidth + gap)))`, `step = n × (cardWidth + gap)`. `cardWidth`·`gap`은 코드 상수가 아니라 렌더된 첫 두 `li`의 `offsetWidth`·`offsetLeft` 차이로 잰다(반응형 폭 280/320에 자동 대응).

### (f) 스크롤 스냅

- f1 (추천): 컨테이너 `snap-x snap-mandatory`, 카드 `snap-start`. 터치 스와이프와 버튼·키보드가 모두 카드 경계에서 멈춘다. e3와 짝이다. 위험(가설): 네이티브 화살표 키가 스냅과 함께 "다음 스냅 위치"로 이동하는지, 마지막 스냅 위치가 스크롤 한계에서 올바르게 잘리는지(마지막 카드 시작 위치 1184 > 최대 1121, 375px 계산값). 브라우저 확인(K2·K4)에서 어긋나면 `snap-proximity`로 낮추고, 그래도 어긋나면 스냅을 빼고 e3만 남긴다(멈춤 조건 아님, 보고만).
- f2: 스냅 없음. 카드가 반쯤 잘린 채 멈출 수 있고 e3의 이점이 줄어든다.

### (g) `useHorizontalScroll.ts` 변경 범위 (추천)

전면 재작성(사용처 1곳, 코드 확인): 휠·마우스 리스너·`isDragging`·`dragState`·`handleMouseDown`·`scrollTo` 삭제. 새 API: `useHorizontalScroll(enabled: boolean)` → `{ scrollContainerRef, canScrollLeft, canScrollRight, update, scrollByPage }`. 상세는 4.3절.

### (h) 페이지 전체 가로 넘침

- 가능하다. 단 **`document.documentElement`가 아니라 `main`**을 잰다(위 1절). `body`는 `overflow-x: hidden`(`styles.css` 162행, 코드 확인)이라 넘쳐도 잘려 보일 뿐 스크롤바가 없고, `main`이 `h-dvh` 안의 스크롤러라 문서 자체는 넘치지 않는다. 그래서 두 값을 모두 재되, 판정은 `main` 기준이다.
- TrendList가 `main`을 넘기게 만들 요인: 로딩 스켈레톤 줄이 `overflow-hidden` 없이 5×(280+16)을 그대로 두는 경우(이 명세는 `overflow-hidden`을 요구), 카드가 `flex-shrink-0`인 채 스크롤 컨테이너 밖에 놓이는 경우. 현재 구조에서 정상 상태는 `overflow-x-auto` 컨테이너가 막으므로 TrendList 자체는 요인이 아니다(코드 판독).
- 남는 다른 요인(범위 밖, 추정): 같은 페이지의 `PortfolioList` 행, `BenchmarkCharts`의 ApexCharts 폭, `TitleComponent`, `Gnb`. 코드로는 확인하지 못했다. 그래서 10절 H2 규칙: `main`이 넘치면 원인 요소를 콘솔 코드로 찾고, **원인이 TrendList 루트 안이면 실패, 밖이면 "범위 밖, 보고"로 적고 M-2 판정에서 제외**한다.

## 4. 구조·클래스·접근성 확정안

### 4.1 `trendList.tsx` 렌더 구조

`isReady = !trendsLoading && !(trendsError && !trends) && hasAnyPrice`로 정한다.

- `hasAnyPrice = dataSource.some((row) => row.latest)`
- 상태 우선순위: ① `trendsLoading` → 로딩 ② `trendsError && !trends` → 오류 ③ `!hasAnyPrice` → 빈 데이터 ④ 정상. (오류 + 이전 데이터가 있으면 정상으로 그린다. 현재 코드의 "오류가 우선"을 바꾸는 점은 13절 확인 사항에 있다.)
- 쿼리 구조분해에 `refetch`를 추가한다. 쿼리 훅 파일은 수정하지 않는다.

```
div.flex.flex-col.w-full.gap-6                         (기존 루트 그대로)
├─ div.flex.flex-col.gap-1                              (기존 헤더 블록)
│   ├─ div.flex.min-h-9.items-center.justify-between.gap-4   (신규: 제목 줄)
│   │   ├─ h2.text-xl.font-medium.text-foreground.tracking-tight  "시장 현황"   (기존)
│   │   └─ {isReady && div.flex.shrink-0.gap-2}               (신규: 버튼 묶음)
│   │        ├─ Button 이전
│   │        └─ Button 다음
│   ├─ {baseDateKey && <p 부제1/><p 부제2/>}   (H-2, 문구·클래스 불변)
│   ├─ {hasDifferentBaseDate && <p 부제3/>}     (H-2 불변)
│   └─ {hasNonConsecutive && <p 부제4/>}        (H-2 불변)
└─ 본문 (4.2 상태별)
```

- 제목 줄 `min-h-9`(36px)는 버튼이 없는 상태(로딩·오류·빈)에서도 제목 줄 높이를 같게 해 상태가 바뀔 때 제목이 흔들리지 않게 한다. 제목 줄이 28px→36px이 되어 부제가 약 4px 아래로 내려가는 변화(계산값)는 허용한다.
- 버튼(정상 상태에서만):

```tsx
<Button
  type="button"
  variant="outline"
  size="icon-sm"
  aria-label="이전 종목"            // 다음: "다음 종목"
  aria-controls={listId}
  aria-disabled={!canScrollLeft}    // 다음: !canScrollRight
  onClick={() => canScrollLeft && scrollByPage('left')}   // 다음: 'right'
  className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
>
  <ChevronLeft aria-hidden="true" />   // 다음: ChevronRight
</Button>
```

(i2를 고르면 `aria-disabled`·`className` 대신 `disabled={!can}`, 핸들러의 `can &&` 불필요.)

### 4.2 본문(상태별 마크업)

**정상(스크롤 컨테이너 + 목록)**

```tsx
<div
  id={listId}
  ref={scrollContainerRef}
  role="region"
  tabIndex={0}
  aria-label="시장 현황 종목 목록"
  onScroll={update}
  className="overflow-x-auto scrollbar-hide snap-x snap-mandatory overscroll-x-contain rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
>
  <ol className="flex gap-4 items-stretch">
    <li className={twMerge('flex w-[280px] sm:w-[320px] snap-start flex-col gap-4 bg-card rounded-lg p-4 border border-border flex-shrink-0 flex-grow-0', 'hover:bg-muted transition-colors duration-200')}>
      {/* H-2 카드 내부: 한 글자도 바꾸지 않는다 */}
    </li>
  </ol>
</div>
```

- `ol`의 `onMouseDown`, `li`의 `onMouseDown`, 컨테이너의 `onMouseDown`·`cursor-*`·`select-none`은 삭제한다.
- `li`에서 바뀌는 것은 `w-[320px]` → `w-[280px] sm:w-[320px]`와 `snap-start` 추가뿐이다.
- `overscroll-x-contain`: 가로 끝에서 스크롤이 바깥(브라우저 뒤로 가기 제스처 등)으로 번지는 것을 막는다(가설). 세로는 영향 없다. **`touch-pan-x`·`touch-none`은 쓰지 않는다**(세로 스와이프가 페이지로 가지 못하게 된다).
- 포커스 링: `ring-ring`(`--ring` #494fdf, 흰 배경 대비 약 6.1:1, 계산값, 3:1 이상). `outline-none`은 브라우저 기본 외곽선을 지우고 `ring`으로 대신한다. 링은 컨테이너 박스 바깥에 그려지며 `PageContainer`의 `p-4`(16px) 안에 들어온다(코드 판독). 링이 잘리면 13절 가설 3.
- `role="region"`에는 이름이 필요하므로 `aria-label` 필수. `ol`에는 `role`·`aria-label`을 주지 않는다.

**로딩**

```tsx
<div role="status" className="flex gap-4 overflow-hidden">
  <span className="sr-only">시장 현황을 불러오는 중입니다</span>
  {DEFAULT_TICKERS.map((ticker) => (
    <div
      key={ticker}
      aria-hidden="true"
      className="h-36 w-[280px] shrink-0 rounded-lg bg-muted animate-pulse motion-reduce:animate-none sm:w-[320px]"
    />
  ))}
</div>
```

- 5장(`DEFAULT_TICKERS.length`)·카드와 같은 폭·`h-36`(144px, 실제 카드 최소 146px과 2px 차이, 계산값). `overflow-hidden`은 필수다(없으면 5×296이 `main`을 넘긴다).
- `CustomSpinner` import·사용 삭제. 로딩 중에는 버튼을 그리지 않는다.
- 데이터가 오면 부제 2줄이 생겨 약 48px(`gap-1` 4 + 20 + 4 + 20, 계산값) 아래로 밀린다. 부제 자리 스켈레톤은 만들지 않고 이 이동을 허용한다(H-4가 `PortfolioList`에서 한 것과 달리 부제 줄 수가 데이터에 달려 있어 높이를 고정할 수 없다).

**오류** (H-3 `benchmarkCharts`·H-4 `portfolioList`와 같은 형식)

```tsx
<div
  role="alert"
  className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
>
  <div className="flex flex-col gap-1">
    <h3 className="text-lg font-semibold text-foreground">시장 현황을 불러올 수 없습니다</h3>
    <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
  </div>
  <Button size="sm" variant="outline" onClick={() => refetch()}>다시 시도</Button>
</div>
```

- `trendsError.message`를 화면에 쓰지 않는다. 버튼은 `type="button"` 생략 가능(폼 밖).
- `다시 시도` 후에는 `data`가 없으므로 쿼리가 `pending`이 되어 로딩 스켈레톤으로 바뀐다(코드 확인, 2절). 아무 반응이 없으면 실패(멈춤 조건 4).
- `retry: 3`(코드 확인) 때문에 최초 실패 후 오류 카드까지 수 초 걸린다. 그동안은 로딩이 유지된다(기본 재시도 간격 1·2·4초면 약 7초, 계산값·라이브러리 기본값은 가설).

**빈 데이터**

```tsx
<div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-6 text-center">
  <h3 className="text-lg font-semibold text-foreground">표시할 시세가 없습니다</h3>
  <p className="text-sm text-muted-foreground">시장 현황 데이터를 찾지 못했습니다.</p>
</div>
```

- 조건: 쿼리 성공 + 5개 종목 모두 `latest` 없음. 일부 종목만 없으면 정상 상태로 그리고 해당 카드는 H-2 규칙(`-`)을 따른다. `benchmarkCharts`의 빈 상태 형식과 같다(코드 확인).
- 이 상태에서는 부제(기준일 문구)가 `baseDateKey` 없음으로 이미 사라진다(코드 확인).

### 4.3 `useHorizontalScroll.ts` 확정안

```ts
export const EDGE_TOLERANCE = 1  // px (순수 함수 파일에서 export)

export const useHorizontalScroll = (enabled: boolean) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState(false)
  const [right, setRight] = useState(false)

  const update = useCallback(() => { /* ref 읽어 getScrollEdges → setLeft/setRight (값이 같으면 React가 건너뜀) */ }, [])

  useEffect(() => {
    if (!enabled) return
    const el = scrollContainerRef.current
    if (!el) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)  // 카드 폭(sm 경계)·목록 폭 변화
    return () => observer.disconnect()
  }, [enabled, update])

  const scrollByPage = useCallback((direction: 'left' | 'right') => { /* 아래 */ }, [])

  return {
    scrollContainerRef,
    canScrollLeft: enabled && left,   // enabled가 꺼지면 effect 안에서 setState하지 않고 파생값으로 끈다
    canScrollRight: enabled && right,
    update,
    scrollByPage,
  }
}
```

- `scrollByPage`: 컨테이너의 첫 두 `li`를 `querySelectorAll('li')`로 읽어 `itemWidth = li0.offsetWidth`, `gap = li1.offsetLeft - li0.offsetLeft - li0.offsetWidth`로 잰다. `li`가 1개면 `gap = 0`, 0개면 `itemWidth = 0`. `step = getPageStep(clientWidth, itemWidth, gap)`. `el.scrollBy({ left: direction === 'left' ? -step : step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })`.
- 삭제: `isDragging`, `dragState`, `handleMouseDown`, `checkScrollability`(이름은 `update`로), `scrollTo`, 휠·mousemove·mouseup·mouseleave 리스너. `addEventListener`·`preventDefault`가 훅에 0건이어야 한다.
- `useEffect` 안에서 `setState`를 동기로 호출하지 않으려고 `enabled` 해제 시 리셋을 파생값으로 처리했다(react-hooks 린트가 `set-state-in-effect`를 막을 수 있음, 가설). `update()`를 effect 안에서 부르는 것이 같은 규칙에 걸리면 `ResizeObserver`의 첫 콜백(관찰 시작 시 한 번 발생, 가설)에 맡기고 직접 호출을 뺀다.
- RTL은 지원하지 않는다(한국어 전용 화면, `scrollLeft` 부호 처리 없음).

### 4.4 `styles.css` (a1일 때만)

```css
@utility scrollbar-hide {
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}
```

파일 끝(`@layer base` 블록 뒤)에 **추가만** 한다. 기존 줄 변경·삭제 0.

## 5. 상호작용 표

전제: 4절 구조. "끝"은 `getScrollEdges`가 해당 방향 false를 돌려주는 위치(허용 오차 1px).

| 입력 | 기대 동작 | 끝에 닿았을 때 | 코드 위치 | 근거 |
|---|---|---|---|---|
| 마우스 휠 세로(카드·컨테이너 위) | **항상 `main`이 세로로 스크롤.** 컨테이너는 움직이지 않음. `wheel` 이벤트는 취소되지 않음 | 해당 없음 | 코드 없음(리스너 삭제) | b1 |
| 마우스 휠 + Shift | 브라우저가 가로로 변환해 컨테이너가 가로 스크롤(스냅 적용) | 끝에서는 더 안 움직이고 번지지 않음(`overscroll-x-contain`) | 네이티브 | 가설(Chrome·Firefox·Edge는 Shift+휠을 가로로 처리하는 것으로 알고 있으나 미확인) |
| 마우스 휠 가로(`deltaX`) | 컨테이너 가로 스크롤 | 끝에서 멈춤, 바깥 가로 이동 없음 | 네이티브 | 가설 |
| 트랙패드 2손가락 | 가로 제스처는 컨테이너 가로, 세로 제스처는 `main` 세로. 대각선은 브라우저가 우세한 축 하나를 택함 | 가로 끝에서 `overscroll-x-contain`으로 뒤로 가기 제스처 방지 | 네이티브 | 가설 |
| 마우스 드래그 | **지원하지 않음.** 카드 글자를 선택할 수 있고(`user-select`가 `none`이 아님) 커서는 기본. 컨테이너가 움직이지 않음 | — | 코드 삭제 | c1 |
| 터치 스와이프 | 가로 스와이프는 컨테이너 가로 스크롤 + 카드 경계에서 스냅, 세로 스와이프는 `main` 세로 스크롤 | 끝에서 멈춤, 번지지 않음 | 네이티브 | 가설(DevTools 터치 에뮬레이션과 실기기 차이 가능) |
| 키보드: Tab | 제목 줄의 이전 → 다음 → 컨테이너(`role=region`) 순. 카드 안에는 포커스 정지점이 없다 → 정상 상태 정지점 3개 | — | `tabIndex={0}`, 버튼 | 코드 확인 |
| 키보드: ←/→ (컨테이너 포커스) | 컨테이너가 가로로 이동. 스냅이 있으면 다음 스냅 위치(카드 1장)로 이동 | 끝에서 이동 없음 | 네이티브 | 가설. K2 실패 시 5.1 대체안 |
| 키보드: Home/End, PageUp/Down, Space | **요구하지 않는다.** 컨테이너가 세로로 넘치지 않으므로 세로 이동은 `main`으로 번질 수 있다(가설). 이 키들이 가로 이동을 해도 되고 안 해도 합격 | — | 네이티브 | 가설 |
| 버튼 클릭 / Enter·Space (버튼 포커스) | `scrollByPage` → 한 화면에 온전히 들어가는 카드 수(최소 1장)만큼 부드럽게 이동. `prefers-reduced-motion: reduce`이면 즉시 이동 | 끝 도달 후 해당 버튼은 `aria-disabled="true"`, 포커스는 버튼에 남음, 클릭 무시. 반대 버튼 활성화 | 4.1·4.3 | 계산값(8절) |

### 5.1 조건부 대체안 (K2 실패 시에만)

컨테이너에 포커스한 상태에서 `ArrowRight`를 눌러도 `scrollLeft`가 늘지 않거나, 스냅 때문에 제자리로 되돌아오면 `onKeyDown`을 추가한다: `ArrowLeft`/`ArrowRight`만 `preventDefault()` 후 `scrollByPage('left' | 'right')`, 그 외 키는 건드리지 않는다. 구현자는 K2 결과를 보고서에 적고 이 안을 적용했음을 알린다(별도 승인 불필요, 멈춤 조건 아님). 이때만 `trendList.tsx`에 `preventDefault`가 1건(키 핸들러 안) 생기므로 체크리스트 C6은 "휠 관련 `preventDefault` 0건"으로 읽는다.

## 6. 버튼 상태

| 상태 | 이전 | 다음 |
|---|---|---|
| 로딩·오류·빈 | 렌더하지 않음 | 렌더하지 않음 |
| 정상, 처음 위치 | `aria-disabled="true"` | 활성 |
| 정상, 중간 | 활성 | 활성 |
| 정상, 끝 | 활성 | `aria-disabled="true"` |
| 정상이나 목록이 컨테이너보다 좁음(큰 화면) | 둘 다 `aria-disabled="true"` | 위와 같음 |
| 측정 전(첫 렌더) | 둘 다 `aria-disabled="true"`(초기 state false) | |

- 끝 판정: `canScrollLeft = scrollLeft > 1`, `canScrollRight = scrollWidth - clientWidth - scrollLeft > 1`(허용 오차 `EDGE_TOLERANCE = 1px`). 소수점 `scrollLeft`·반올림 때문에 끝에서도 오른쪽이 켜져 있는 문제를 막는다. 1px 근거: 브라우저가 `scrollLeft`를 소수로 돌려줘도 한 픽셀 이내(가설).
- 이 앱에서 목록 폭 최대 1664(800px), 컨테이너 최대 1136(`PageContainer` 1200 − 64)이라 정상 상태에서 둘 다 비활성인 경우는 현재 5종목에서는 생기지 않는다(계산값). 그래도 안전하게 렌더한다.
- 포커스 링: `Button`의 `focus-visible:ring-2 ring-ring/50`을 그대로 쓴다(수정 없음).

## 7. 상태별 표

| 상태 | 조건 | 제목 줄 | 본문 | 버튼 | 높이(참고) | 접근성 |
|---|---|---|---|---|---|---|
| 로딩 | `trendsLoading` | `h2`만 | 스켈레톤 5장(`h-36`, `w-[280px] sm:w-[320px]`) | 없음 | 144 | `role="status"` 이름 `시장 현황을 불러오는 중입니다`, 카드는 `aria-hidden` |
| 오류(데이터 없음) | `trendsError && !trends` | `h2`만 | 오류 카드(`h3` + 문장 + `다시 시도`) | 없음 | 약 170~200(h3 28 + p 20 + gap + 버튼 36 + p-6 48, 계산값 약 176) | `role="alert"` |
| 빈 데이터 | 성공 + 모든 종목 `latest` 없음 | `h2`만 | 빈 카드(`h3` + `p`) | 없음 | 약 100(계산값 24+28+4+20+24) | 없음(정적) |
| 부분 데이터 | 일부 종목 `latest` 없음 | `h2` + 부제 + 버튼 | 정상 카드, 해당 종목은 H-2의 `-` | 있음 | 146 이상 | H-2 그대로 |
| 정상 | 위 외 | `h2` + 부제 1~4 + 버튼 | 스크롤 컨테이너 + 카드 5장 | 있음 | 146 이상 | `region` + 포커스 가능 |
| 오류 + 이전 데이터 | `trendsError && trends` | 정상과 같음 | 정상(마지막 성공 데이터) | 있음 | 같음 | 오류 노출 없음(추정: 사용자에게 알릴 필요가 있으면 별도 결정, 13절) |
| 오류 → `다시 시도` | 클릭 | | 로딩 스켈레톤으로 전환 → 결과로 전환 | | | 반응 없으면 실패 |

확인 사항 8 해소 조건: 로딩 상태에서 `.animate-spin` 요소가 `TrendList` 안에 0개이고, `role="status"` 안에 텍스트(`sr-only`)가 있으며, 4×4px 빈 박스(텍스트 없는 `rounded-lg` 박스)가 없다. 스켈레톤 카드는 `aria-hidden` 장식이지만 `role=status` 컨테이너가 이름(텍스트)을 가진다.

## 8. 카드 폭·간격·넘기는 양 (계산값)

| 항목 | 375px | 800px | 1200px 이상 |
|---|---|---|---|
| 카드 폭 | 280(`sm` 미만) | 320(`sm`=640 이상) | 320 |
| 컨테이너 폭 | 343(375 − `p-4` 32, Gnb가 위에 있음: `flex-col md:flex-row`) | `main` 폭 − `md:p-6` 48. Gnb 폭에 따라 달라짐(H-1 미확인, 추정). Gnb 64px 가정 시 688 | 1136 이하(`PageContainer` 1200 − `lg:p-8` 64) |
| 목록 전체 폭 | 5×280 + 4×16 = 1464 | 5×320 + 4×16 = 1664 | 1664 |
| 최대 `scrollLeft` | 1464 − 343 = 1121 | 1664 − 688 = 976(가정) | 1664 − 1136 = 528 |
| 한 화면에 온전히 보이는 카드 | 1장 + 오른쪽 카드 47px 노출(343 − 280 − 16) | 2장 + 오른쪽 카드 32px 노출(688 − 656, 가정) | 3장 + 4번째 카드 112px 노출(1136 − 1008 − 16, 계산값) |
| 넘기는 양(`getPageStep`) | 296 | 672 | 1008 |
| 버튼 클릭 수(처음→끝) | 296·592·888·1121(4번째는 남은 233만 이동) = 4 | 672, 976(남은 304) = 2 | 1008→528(남은) = 1(`528 < 1008`이므로 1번) |
| 스냅 위치 | 0·296·592·888·(1184→1121로 잘림) | 0·336·672·1008(→976로 잘림)·1344(→976) | 해당 없음 |
| 버튼 묶음 폭 | 36×2 + 8 = 80 | 같음 | 같음 |

- 스켈레톤·정상 카드의 폭 차이 0. 로딩→정상 전환 시 카드 폭이 같다.
- 375px 제목 줄: 제목 `시장 현황`(text-xl, 약 80px 추정) + 버튼 80 + gap 16 = 약 176 ≤ 343. 넘치지 않는다(추정).

## 9. 테스트 예시 (순수 함수)

위치 제안: `src/lib/horizontalScroll.ts`(export `EDGE_TOLERANCE`, `getScrollEdges`, `getPageStep`) + `src/lib/horizontalScroll.test.ts`. `utils.ts`는 건드리지 않는다. 기존 `utils.test.ts`와 같은 위치·`vitest run`에 포함된다(코드 확인: `src/lib/utils.test.ts` 존재).

### 9.1 `getScrollEdges({ scrollLeft, scrollWidth, clientWidth }, tolerance = 1)` → `{ canScrollLeft, canScrollRight }`

| ID | scrollLeft | scrollWidth | clientWidth | 기대 | 비고 |
|---|---|---|---|---|---|
| E1 | 0 | 1664 | 688 | `{false, true}` | 처음 |
| E2 | 300 | 1664 | 688 | `{true, true}` | 중간 |
| E3 | 976 | 1664 | 688 | `{true, false}` | 정확히 끝 |
| E4 | 975.5 | 1664 | 688 | `{true, false}` | 남은 0.5 ≤ 1 |
| E5 | 975 | 1664 | 688 | `{true, false}` | 남은 1 ≤ 1(경계, 허용) |
| E6 | 974.9 | 1664 | 688 | `{true, true}` | 남은 1.1 > 1 |
| E7 | 0.5 | 1664 | 688 | `{false, true}` | 왼쪽 0.5 ≤ 1 |
| E8 | 1 | 1664 | 688 | `{false, true}` | 경계: `> 1`만 true |
| E9 | 1.1 | 1664 | 688 | `{true, true}` | |
| E10 | 0 | 688 | 688 | `{false, false}` | 넘치지 않음 |
| E11 | 0 | 600 | 688 | `{false, false}` | 남은 값 음수 |
| E12 | 1121 | 1464 | 343 | `{true, false}` | 375px 끝 |
| E13 | -0.5 | 1664 | 688 | `{false, true}` | 음수 방어 |

### 9.2 `getPageStep(clientWidth, itemWidth, gap)` → px

`n = max(1, floor((clientWidth + gap) / (itemWidth + gap)))`, 결과 `n × (itemWidth + gap)`. `itemWidth <= 0`이면 `clientWidth`.

| ID | clientWidth | itemWidth | gap | 기대 | 비고 |
|---|---|---|---|---|---|
| P1 | 343 | 280 | 16 | 296 | 375px, 359/296 = 1.21 → 1장 |
| P2 | 688 | 320 | 16 | 672 | 704/336 = 2.09 → 2장 |
| P3 | 1136 | 320 | 16 | 1008 | 1152/336 = 3.43 → 3장 |
| P4 | 656 | 320 | 16 | 672 | 정확히 2장 폭(경계) → 2 |
| P5 | 655 | 320 | 16 | 336 | 671/336 = 1.997 → 1 |
| P6 | 300 | 320 | 16 | 336 | 카드가 컨테이너보다 넓어도 최소 1장 |
| P7 | 0 | 320 | 16 | 336 | 최소 1장 |
| P8 | 343 | 280 | 0 | 280 | gap 0, 343/280 = 1.22 → 1장 |
| P9 | 343 | 0 | 16 | 343 | 카드 측정 실패 대비 |

### 9.3 DOM 측정·휠 판정

휠 판정 순수 함수는 **만들지 않는다**(핸들러 삭제). 브라우저 검증 I1에서 `dispatchEvent` 반환값으로 확인한다.

## 10. 800px·375px 검증 기준

브라우저 확인은 Home에서 한다(게스트 계정 가능). 800px·375px 두 폭에서 로딩(네트워크 Slow 3G 또는 요청 차단 후 새로고침)·정상·오류(요청 차단)를 본다. 로딩 폭 측정은 스켈레톤이 보이는 짧은 시간이라 DevTools Network를 `Slow 3G`로 두고 새로고침 직후에 한다.

### 10.1 콘솔 코드

```js
// 정상 상태 측정
const h = [...document.querySelectorAll('h2')].find((e) => e.textContent.trim() === '시장 현황')
const root = h.closest('div.gap-6')
const sc = root.querySelector('[role=region]')
const main = document.querySelector('main')
const de = document.documentElement
const lis = [...sc.querySelectorAll('li')]
console.table({
  rootOverflow: root.scrollWidth - root.clientWidth,       // 통과: <= 0
  mainOverflow: main.scrollWidth - main.clientWidth,       // 통과: <= 0 (H1)
  docOverflow: de.scrollWidth - de.clientWidth,            // 통과: <= 0 (H1)
  scClient: sc.clientWidth, scScroll: sc.scrollWidth,      // scScroll > scClient (스크롤 가능)
  cards: lis.length,                                       // 5
  cardWidths: lis.map((li) => Math.round(li.getBoundingClientRect().width)).join(),   // 375: 280 x5 / 800: 320 x5
  cardInnerOverflow: lis.map((li) => li.scrollWidth - li.clientWidth).join(),         // 모두 <= 0
  barHeight: sc.offsetHeight - sc.clientHeight,            // 0 (스크롤바 없음, Windows 기준)
  scrollbarWidth: getComputedStyle(sc).scrollbarWidth,     // 'none' (a1·a2)
  userSelect: getComputedStyle(lis[0]).userSelect,         // 'none'이 아님
  cursor: getComputedStyle(sc).cursor,                     // 'auto' ('grab' 아님)
})
```

```js
// 로딩 상태 측정 (role=status)
const st = [...document.querySelectorAll('[role=status]')].find((e) => e.textContent.includes('시장 현황'))
const main = document.querySelector('main')
({
  text: st.textContent, cards: st.querySelectorAll('[aria-hidden=true]').length,       // 5
  h: Math.round(st.firstElementChild.nextElementSibling.getBoundingClientRect().height), // 144
  spinners: document.querySelectorAll('.animate-spin').length,                        // 0 (TrendList 안)
  mainOverflow: main.scrollWidth - main.clientWidth,                                  // <= 0
  clipped: getComputedStyle(st).overflowX,                                            // 'hidden'
})
```

```js
// H2: main이 넘칠 때 원인 요소 찾기 (스크롤·숨김 컨테이너 안쪽은 제외)
const main = document.querySelector('main'); const limit = main.getBoundingClientRect().right + 1
const clipped = (el) => { for (let p = el.parentElement; p && p !== main; p = p.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true } return false }
;[...main.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > limit && !clipped(el))
  .map((el) => ({ tag: el.tagName, cls: String(el.className).slice(0, 60), right: Math.round(el.getBoundingClientRect().right), inTrend: !!el.closest('div.gap-6')?.querySelector('h2')?.textContent.includes('시장 현황') }))
```

```js
// 휠 비차단 (I1): 취소되면 false가 나온다
;(() => { const sc = document.querySelector('[role=region][aria-label="시장 현황 종목 목록"]')
  return sc.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true })) })()   // 기대: true
```

### 10.2 통과 조건

| 기준 | 800px | 375px | 측정 |
|---|---|---|---|
| TrendList 루트 넘침 | `root.scrollWidth <= clientWidth` | 같음 | 10.1 정상 |
| 카드 폭 | 320 ×5 | 280 ×5 | `cardWidths` |
| 카드 내부 넘침 | 5장 모두 `li.scrollWidth <= clientWidth` | 같음 | `cardInnerOverflow` |
| 스크롤 가능·스크롤바 없음 | `scScroll > scClient`, `barHeight = 0` | 같음 | 위 |
| 오른쪽 카드 일부 노출(스크롤 단서) | 3번째 카드 왼쪽이 컨테이너 오른쪽 안에 있음(Gnb 폭에 따라 변동, 판정은 "둘째 카드 오른쪽 끝이 컨테이너 오른쪽보다 작거나 같고 다음 카드가 일부 보임" 또는 단순히 `scScroll > scClient + 10`) | 둘째 카드 일부(약 47px)가 보임: 둘째 카드 `left < 컨테이너 right`, 첫 카드 `right + 16 < 컨테이너 right` | `getBoundingClientRect` |
| 제목 줄 | `h2`와 버튼 두 개가 같은 줄(`h2` 상단·버튼 상단 차 ≤ 8px), 버튼 36×36 | 같음, 줄바꿈 없음 | `getBoundingClientRect` |
| H1 페이지 넘침 | `main.scrollWidth <= main.clientWidth`, `document` 같음 | 같음 | `mainOverflow`·`docOverflow` |
| H2 (H1 실패 시) | 10.1 H2 결과에 `inTrend: true`인 요소가 없음 → 통과(원인이 밖이면 "범위 밖, 보고") | 같음 | H2 코드 |
| 로딩 | 스켈레톤 5장 `h = 144`, `.animate-spin` 0, `mainOverflow <= 0` | 같음 | 로딩 코드 |
| 오류 카드 넘침 | `오류 카드.scrollWidth <= clientWidth` | 같음(clientWidth ≈ 343, 계산값) | 콘솔 |
| 오류 카드 줄 | `h3` 1~2줄 허용, 버튼이 카드 밖으로 나가지 않음 | 같음 | 스크린샷 |

800px는 Gnb 폭에 따라 컨테이너 폭이 달라질 수 있으므로(추정) 숫자가 아니라 "넘침 없음·카드 폭 값(280/320)" 조건으로 판정한다.

## 11. 검증 체크리스트

판정은 (c)를 그대로 만족하면 통과, 하나라도 어긋나면 실패. 결정은 추천안(a1·b1·c1·d1·e3·f1·i1) 기준이며 "(결정)"은 사용자가 고른 안에 맞춰 판정한다. 브라우저는 Windows 데스크톱 Chrome 기준(스크롤바 두께 판정 때문).

### 11.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| C1 | 스크롤바가 보이지 않는다 (결정 a) | a1: grep `@utility scrollbar-hide` in `styles.css`. 콘솔 `barHeight`·`scrollbarWidth`. a2: grep `scrollbar-width:none` in `trendList.tsx` | a1: `styles.css`에 1건, `scrollbar-hide` 사용 1건. `barHeight` 0, `scrollbarWidth` `none`. a2: `trendList.tsx`에 임의 속성 존재, `styles.css` diff 0 |
| C2 | 헤더: 제목과 버튼이 같은 줄 오른쪽 | 10.1 + 스크린샷 | `h2`와 버튼이 한 줄, 버튼 `36×36`, 800·375 모두 줄바꿈 없음 |
| C3 | 버튼 크기·모양이 Button 체계 | grep `size="icon-sm"` in `trendList.tsx`, grep `h-8 w-8` → 0 | `icon-sm` 2건, `h-8 w-8` 0건, `rounded-full` 계산 스타일(`border-radius` ≥ 18px) |
| C4 | 버튼 접근성 이름·제어 대상 | 접근성 트리 | 이름 `이전 종목`/`다음 종목`, 버튼 둘 다 `aria-controls` = 컨테이너 `id`, 아이콘은 트리에 없음(`aria-hidden`) |
| C5 | 컨테이너가 키보드로 도달 가능한 이름 있는 영역 | 접근성 트리, 키보드 Tab | `region` 이름 `시장 현황 종목 목록`, `tabindex="0"`. Tab 순서 이전 → 다음 → 영역(정지점 3개). 카드 안 정지점 0 |
| C6 | 포커스 링 보임 | 컨테이너에 Tab으로 포커스 후 계산 스타일·스크린샷 | `box-shadow`에 `rgb(73, 79, 223)` 포함. 링이 `main`·카드에 잘리지 않음(스크린샷). 브라우저 기본 외곽선이 겹쳐 두 겹이 아님 |
| C7 | 휠 가로 변환·드래그 코드 삭제 | grep `preventDefault\|addEventListener\|onMouseDown\|handleMouseDown\|isDragging\|dragState\|stopPropagation\|cursor-grab\|select-none\|wheel` in `trendList.tsx`·`useHorizontalScroll.ts` | 0건(5.1 대체안 적용 시 `preventDefault`만 키 핸들러 안 1건 허용) |
| C8 | 카드 폭 반응형·스냅 클래스 | grep `w-\[320px\]` → 0, `w-\[280px\] sm:w-\[320px\]` → 카드 1건 + 스켈레톤 1건, `snap-x snap-mandatory`(컨테이너) 1건, `snap-start`(카드) 1건. 콘솔 `cardWidths` | 일치. 375px 280×5, 800px 320×5 |
| C9 | 카드 내부 불변 | 11.2 G1 | G1 통과 |
| C10 | 카드 글자 선택 가능 | 콘솔 `userSelect`, 카드 가격 텍스트를 마우스로 드래그 선택 | `none` 아님, 선택이 된다. 컨테이너가 가로로 움직이지 않음 |
| I1 | 세로 휠이 페이지를 막지 않음 | 800px: 카드 위에 마우스를 두고 휠 아래로(`main.scrollTop` 증가), 콘솔 휠 코드 | 휠 코드 반환 `true`. `main.scrollTop`이 증가하고 `sc.scrollLeft`는 변하지 않음. 끝(왼쪽 0·오른쪽 끝) 두 위치에서 모두 |
| I2 | Shift+휠·가로 휠 | 같은 위치에서 Shift+휠 | 가로로 이동(가설, 브라우저가 안 해도 실패 아님: 그 경우 보고만). 이동 후 카드 경계에서 멈춤 |
| I3 | 터치 | DevTools 375px 터치 에뮬레이션: 가로 스와이프, 컨테이너 위 세로 스와이프 | 가로는 컨테이너 이동·카드 경계 멈춤, 세로는 `main` 세로 스크롤. `touch-pan-x`·`touch-none` grep 0건 |
| I4 | 마우스 드래그 없음 | 카드와 카드 사이 틈·카드 위에서 마우스 누르고 끌기 | 컨테이너 움직이지 않음, 커서 `auto`, 글자 선택됨 |
| I5 | 키보드 ←/→ (K2) | 컨테이너에 포커스, ArrowRight 3회·ArrowLeft 3회 | 매번 `scrollLeft`가 늘고/줄고, 처음으로 돌아오면 `scrollLeft` ≤ 1. 안 되면 5.1 대체안 적용 후 재확인(적용했다고 보고) |
| I6 | 버튼 클릭 이동량 (e3) | 375px: 다음 3번 클릭 후 `scrollLeft`. 800px: 다음 1번 | 375px 888(±2). 800px는 컨테이너 폭을 콘솔로 읽어 9.2 식으로 계산한 값과 일치(Gnb 64px 가정 시 672). 클릭마다 카드 경계(`li` 왼쪽 = 컨테이너 왼쪽, ±1px) |
| I7 | 끝 판정·버튼 상태 | 오른쪽 끝까지 클릭 | 끝에서 다음 `aria-disabled="true"`, 이전 활성. 소수 `scrollLeft`에서도 끝이면 비활성(E4~E5). 처음에는 이전 비활성 |
| I8 | 끝에서 포커스 유지 (결정 i) | 키보드로 다음 버튼에 포커스 후 Enter 반복 | 끝에 닿은 뒤 `document.activeElement`가 여전히 다음 버튼. 이후 Enter는 아무 일도 안 함. (i2 선택 시: 포커스 이동 여부를 보고만 하고 판정 제외) |
| I9 | 리사이즈 대응 | 정상 상태에서 창 폭을 800 → 375 → 1400으로 변경(새로고침 없이) | 변경 직후 버튼 상태가 맞음(1400에서 컨테이너 ≤ 1136이라 여전히 스크롤 가능하면 다음 활성, 모두 보이면 둘 다 `aria-disabled`). 스크롤 이벤트 없이도 갱신 |
| I10 | 모션 줄이기 | DevTools Rendering `prefers-reduced-motion: reduce`, 다음 클릭 | 부드러운 애니메이션 없이 즉시 이동. 스켈레톤 `animate-pulse` 계산 `animation-name`이 `none` |
| S1 | 로딩 구조 (확인 사항 8) | grep `CustomSpinner`, `animate-spin`, `p-12` in `trendList.tsx` → 0. grep `role="status"` 1건, `animate-pulse motion-reduce:animate-none` 1건, `sr-only`에 `시장 현황을 불러오는 중입니다`. 로딩 콘솔 코드 | grep 일치. 스켈레톤 5장 144px, `.animate-spin` 0, 텍스트 없는 4×4 박스 없음, `overflow-x: hidden`, `mainOverflow <= 0` |
| S2 | 오류 카드 형식 | grep `trendsError.message` → 0, `role="alert"` 1건, `border-destructive/20` 1건, `다시 시도` 1건, `refetch` 1건, `text-destructive` 0건. 브라우저: 요청 차단 상태 | grep 일치. `h3` 계산 색 `rgb(25, 28, 31)`, 문구 `시장 현황을 불러올 수 없습니다`/`잠시 후 다시 시도해 주세요.`. 서버 오류 원문이 화면 텍스트에 없음. 버튼 `다시 시도` 36px(`Button size="sm"`) |
| S3 | 재시도 | 오류 상태에서 요청 차단 해제 후 `다시 시도` | 즉시 로딩 스켈레톤(또는 결과)이 보임. 반응 없으면 실패(멈춤 조건 4) |
| S4 | 빈 데이터 | `/api` 응답 빈 배열로 가정(DevTools 응답 오버라이드 또는 Mock). 어려우면 코드 판독으로 대체하고 보고 | 빈 카드 문구 `표시할 시세가 없습니다`, 버튼·부제 없음. 가능하지 않으면 "미확인, 코드 판독 통과"로 기록 |
| S5 | 부분 데이터·H-2 상태 유지 | 일부 종목 가격 없음(코드 판독) | 해당 카드는 `-` 표기, 정상 상태로 그려짐 |
| S6 | 상태 우선순위 | 코드 판독: 로딩 → 오류(`trendsError && !trends`) → 빈 데이터 → 정상 | 일치. 오류 + 이전 데이터면 카드가 나온다 |
| S7 | 제목 줄 높이 | 로딩 ↔ 정상 전환 | 제목 `h2`의 y 위치가 로딩·정상 사이에서 같음(버튼 유무로 변하지 않음) |
| W1 | 800px | 10.2 800px 열 | 전 항목 통과 |
| W2 | 375px | 10.2 375px 열 | 전 항목 통과 |
| H1 | 페이지 가로 넘침(`main`·`document`) | 10.1 정상·로딩 상태 모두 | `main.scrollWidth <= clientWidth`, `document` 같음 (800·375) |
| H2 | H1 실패 시 원인 위치 | 10.1 H2 코드 | `inTrend: true` 요소 0개. 밖이면 "범위 밖"으로 보고(M-2 실패 아님) |
| T1 | 순수 함수 단위 테스트 | `pnpm vitest run src/lib/horizontalScroll.test.ts` | 9.1 E1~E13, 9.2 P1~P9 모두 통과(`it.each`) |
| T2 | 훅 단순화 | 훅 파일 판독 | 반환 키가 `scrollContainerRef, canScrollLeft, canScrollRight, update, scrollByPage` 5개, `useCallback`으로 `update` 메모, `ResizeObserver` 사용, `enabled` 인자 |
| D1 | 새 토큰·하드코딩 없음 | grep `style=\{\{`, `(bg\|text\|border\|ring)-(white\|black\|gray\|slate\|zinc\|neutral\|stone)`, `#[0-9a-fA-F]{3,6}` in 변경 파일 | 0건. 사용한 색 클래스는 `bg-card bg-muted text-foreground text-muted-foreground border-border border-destructive/20 ring-ring`뿐 |
| D2 | 버튼·카드 체계 | grep `Button` 크기 | 이전/다음 `icon-sm`, 오류 `sm`. `rounded-lg` 카드(`li`·오류·빈) |

### 11.2 회귀·공통 (G)

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | H-2 카드 내부·헬퍼 diff 0 | `git diff -U0 -- src/components/home/trendList.tsx`의 hunk 헤더(`@@ -시작,개수`)를 **옛 줄 번호** 기준으로 본다 | 옛 20~114행(`MAX_CONSECUTIVE_GAP_DAYS`·`toDateKey`·`getDirection`·`DIRECTION_STYLE`·`useMemo`·`formatShortDate`·`hasDifferentBaseDate`·`hasNonConsecutive`)과 옛 211~278행(`li` 자식 전체: 이름 블록·가격 블록·R10/R11 줄)을 건드리는 hunk 0개. 허용 변경 구간: 1~18(import), 50~61(쿼리 구조분해에 `refetch` 추가), 116~210, 279~287 |
| G2 | 카드 외곽만 변경 | 위 diff 중 `li` 여는 태그(옛 203~210행) | 바뀐 것은 `w-[320px]` → `w-[280px] sm:w-[320px]`, `snap-start` 추가, `onMouseDown` 삭제뿐 |
| G3 | 포매터 사용 불변 | grep `formatUsd\|formatSignedUsd\|formatSignedPercent` in `trendList.tsx` | 건수 변경 전과 같음(3종, 각 호출 위치 불변) |
| G4 | `ui/*`·`utils.ts`·다른 Home 컴포넌트·서버·쿼리 훅 diff 0 | `git diff --stat` | `src/components/ui/`, `src/lib/utils.ts`, `src/components/home/`의 `trendList.tsx` 외 파일, `src/lib/hooks/query/`, `src/lib/server/`, `src/routes/` 모두 없음 |
| G5 | `styles.css` 변경 범위 | `git diff -- src/styles.css` (a1) | `+` 줄만, `-` 줄 0, 기존 `@layer base`·토큰 불변. (a2면 diff 0) |
| G6 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G7 | 타입·린트·테스트 | `pnpm check` (tsc → eslint → design-check → vitest) | 종료 코드 0. 미사용 import(`useEffect`, `CustomSpinner`) 없음 |
| G8 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `trendList.tsx`, `useHorizontalScroll.ts`, `styles.css`(a1), 신규 `horizontalScroll.ts`·`horizontalScroll.test.ts`. 그 외 없음(문서 `docs/design-review/m-2/*` 제외) |
| G9 | 페이지 세로 스크롤 정상 | I1과 동일: 로딩·정상·오류 상태 각각에서 카드(또는 상태 카드) 위 휠 | 모든 상태에서 `main`이 스크롤되고 막히지 않음 |
| G10 | 다른 Home 카드 화면 불변 | 내 포트폴리오·추천·벤치마크 카드를 열어 이전과 비교(스크린샷) | 같음 |
| G11 | `console.*` 미추가 | grep `console\.` in 변경 파일 | 신규 0건 |
| G12 | `useHorizontalScroll` 사용처 | grep `useHorizontalScroll` in `src/` | `trendList.tsx` 1곳(+정의 파일)뿐 |

## 12. 구현 작업 단위 (파일 단위, 같은 파일 두 작업 금지)

| 순서 | 작업 | 수정·생성 파일 | 의존 | 내용 |
|---|---|---|---|---|
| 1 | 순수 함수·테스트(신규) | `src/lib/horizontalScroll.ts`, `src/lib/horizontalScroll.test.ts` | 없음 | `EDGE_TOLERANCE`, `getScrollEdges`, `getPageStep`. 9절 E·P 예시를 `it.each`로 |
| 2 | 스크롤바 유틸리티 | `src/styles.css` | 없음(사용자가 a1을 고른 경우만) | 4.4절 `@utility` 추가만 |
| 3 | 훅 재작성 | `src/lib/hooks/useHorizontalScroll.ts` | 1 | 4.3절. 순수 함수 import |
| 4 | 화면 | `src/components/home/trendList.tsx` | 2(a1이면), 3 | 4.1·4.2절. 쿼리 구조분해에 `refetch` 추가, `useId`, `isReady`, 상태 4종 |
| 5 | 리뷰어 교차 검토 | (수정 없음) | 1~4 | 11절 표, 브라우저 800·375 확인 |

- 1·2는 서로 독립, 3은 1 뒤, 4는 2·3 뒤. 같은 파일을 두 작업이 건드리지 않는다.
- 수정 금지: `src/components/ui/*`, `src/lib/utils.ts`·`utils.test.ts`, `src/components/home/`의 다른 파일, `src/lib/hooks/query/*`, `src/lib/server/*`, `src/routes/**`, `src/components/spinner/*`, `src/components/container/pageContainer.tsx`, `scripts/*`.
- **멈추고 사용자에게 묻는 조건**:
  1. 수정 금지 파일을 바꿔야 해결되는 문제를 만났을 때.
  2. 사용자가 a1을 고르지 않았는데 `styles.css` 수정이 필요해졌을 때(a2로 해결 가능하면 a2로 가고 보고).
  3. 4절의 클래스 외에 새 색·토큰이 필요할 때.
  4. 오류 카드의 `다시 시도`가 반응이 없을 때(S3 실패). 훅 수정은 금지이므로 보고하고 멈춘다.
  5. H1이 실패하고 H2 코드가 `inTrend: true` 요소를 지목할 때(TrendList 안 원인): 먼저 `overflow-hidden`·폭 클래스로 해결을 시도하고, 안 되면 멈춘다. 원인이 TrendList 밖이면 멈추지 말고 "범위 밖"으로 보고한다.
  6. 린트(`react-hooks`)가 4.3절 구조를 막아 구조 변경이 필요할 때.
- 사용자가 (a)~(i)에서 다른 안을 고르면 해당 절을 그 안으로 바꿔 구현하고, (b)·(c) 변경(휠 유지·드래그 유지)은 매니저에게 명세 갱신을 요청한다.

## 13. 확인 필요 사항

### 13.1 결정(사용자) — 3절

(a) a1(`styles.css` 수정 승인 필요), (b) b1, (c) c1, (d) d1, (e) e3, (f) f1, (g) 전면 재작성, (h) `main` 기준 H1·H2, (i) i1. 추가로 **오류 + 이전 데이터가 있을 때 카드를 그대로 보여 줘도 되는가**(4.2절 우선순위). 현재 코드는 오류가 우선이라 카드를 지운다. 사용자에게 갱신 실패를 알리려면 작은 안내가 필요하며 이번 범위에서는 만들지 않았다(추정: 그 경우는 거의 없음, `refetchOnWindowFocus: false`·`staleTime` 5분).

### 13.2 추정·가설 (구현 후 확인)

1. (가설) Shift+휠이 Chrome·Edge·Firefox에서 가로 스크롤로 변환된다. 안 되면 버튼·키보드·트랙패드로 충분하다고 보고 보고만 한다(I2).
2. (가설) `overflow-x:auto` + `tabIndex=0` 컨테이너에서 ←/→가 가로 이동하고, 스냅이 있을 때 다음 스냅 위치로 간다(I5). 안 되면 5.1 대체안.
3. (가설) 포커스 링(`ring-2`)이 `main`의 `overflow-y-auto`(x도 auto)에 잘리지 않는다. `PageContainer`가 최소 16px을 준다(코드 확인).
4. (가설) `snap-mandatory`가 마지막 위치(스크롤 한계)를 정상 처리한다. 안 되면 `snap-proximity`.
5. (가설) `overscroll-x-contain`이 트랙패드 뒤로 가기 제스처를 막는다.
6. (가설) `@utility`가 현재 Tailwind 4.1.18 설정에서 동작하고 `scrollbar-hide`가 생성된다(`styles.css`는 `@import 'tailwindcss'`를 쓴다, 코드 확인).
7. (가설) `ResizeObserver`가 관찰 시작 직후 한 번 콜백을 호출한다. 호출되지 않으면 effect에서 `update()`를 직접 부른다(4.3절).
8. (가설) `retry: 3`의 기본 재시도 간격(1·2·4초)으로 오류 카드까지 약 7초(계산값).
9. (추정) 800px에서 `main` 폭은 Gnb 폭(접힘 `w-16` 또는 펼침)에 따라 달라진다. H-1 미확인. 검증은 숫자가 아니라 조건으로 판정한다.
10. (추정) 375px에서 Gnb가 위쪽(`flex-col`)이라 `main` 폭이 375다(코드 확인: `flex-col md:flex-row`, 그러나 `Gnb` 내부 높이·열림 상태는 확인하지 않음).
11. 빈 데이터(S4)는 서버 응답 조작이 어려워 코드 판독으로 대체할 수 있다.
12. 로딩 스켈레톤의 모션 감소 설정 검증(I10)은 DevTools 에뮬레이션 기준이다.

### 13.3 `home.md` 갱신 시 바꿀 문장 (이번에는 수정하지 않음)

| 위치 | 현재 문장 | 바꿀 문장 |
|---|---|---|
| M-2 문제 첫 줄 `scrollbar-hide` | `…src/ 어디에도 이 유틸리티가 정의돼 있지 않다…` | (해결 후) `styles.css`에 `@utility scrollbar-hide`를 정의했다(또는 a2: `trendList.tsx`에서 임의 속성으로 처리). |
| M-2 문제 `handleWheel` | `…페이지 세로 스크롤이 막힌다. (추정…)` | `세로 휠이 캐러셀 위에서 가로 이동으로 바뀌어 main의 세로 스크롤이 막혔다(코드 확인). 휠 핸들러를 제거했다.` |
| M-2 문제 추가 | (없음) | `카드 위에서는 드래그가 시작되지 않았고(li의 stopPropagation) 커서만 cursor-grab이었다. 카드 글자도 select-none으로 선택할 수 없었다(코드 확인). 마우스 드래그는 제거했다.` |
| M-2 개선안 버튼 | `버튼을 제목과 같은 줄 오른쪽(justify-between)으로 이동해… aria-label="이전 종목"/"다음 종목".` | `버튼은 제목 줄 오른쪽, Button size="icon-sm"(36px), aria-label 이전 종목/다음 종목, aria-controls, 끝에서는 aria-disabled(포커스 유지).` |
| M-2 개선안 카드 폭 | `카드 폭 w-[280px] sm:w-[320px]. 컨테이너에 tabIndex={0}, role="region", aria-label="시장 현황 종목 목록", 포커스 링 focus-visible:ring-2 ring-ring.` | 유지(반영됨). `+ snap-x snap-mandatory, 카드 snap-start, overscroll-x-contain. 한 번에 넘기는 양은 온전히 보이는 카드 수만큼(최소 1장).` |
| M-2 개선안 휠 | `세로 휠 가로 변환은 제거하거나 Shift+휠일 때만 동작(로직 변경, 확인 사항 10).` | `세로 휠 가로 변환은 제거했다(확인 사항 10 해결). 가로 이동은 버튼·네이티브 Shift+휠·트랙패드·터치.` |
| M-2 개선안 오류 | `오류는 <p>{trendsError.message}</p> 원문 노출 → PortfolioList의 오류 블록 형식으로 통일.` | `오류는 role="alert" 카드(제목 text-foreground, 원문 비노출, 다시 시도 refetch)로 통일. 로딩은 카드 크기 스켈레톤 5장(role="status", animate-pulse motion-reduce:animate-none).` |
| 4절 확인 사항 8 | `(일부 해결, H-4) …TrendList 구간은 M-2로 넘긴다…` | `(해결, M-2) TrendList 로딩 박스를 스켈레톤 카드로 바꿔 크기 없는 스피너가 남지 않는다. 측정은 서버 렌더 첫 프레임이 아니라 Slow 3G 새로고침 기준.` |
| 4절 확인 사항 10 | `시장 현황 캐러셀에서 세로 휠의 가로 변환을 없애도 되는지.` | `(해결: 사용자 결정 후) 제거했다. 세로 휠은 항상 main 세로 스크롤이다.` |
| 3절 B행 | `…캐러셀 접근성·상태(M-2 남음)` | `…캐러셀 접근성·상태(M-2 반영). styles.css에 scrollbar-hide 정의 추가(a1).` |
| H-1·H-2 "375px 미검증" 문구(51행 등) | `375px 미검증(M-2 이후).` | M-2 검증 후 `375px 검증 완료(M-2)`와 결과를 적는다 |

## 14. 추가 제안 (범위 밖, 짧게)

- `CustomSpinner`는 기본 크기가 없어(`size-*` 없음, 코드 확인) 이 파일에서는 사라지지만 `portfolioMetrics` 등 다른 곳에 남아 있다(L-1).
- 시장 현황 영역만 카드 컨테이너(`bg-card rounded-xl border p-6`) 없이 페이지 배경 위에 있어 다른 Home 카드와 모양이 다르다(M-3). 이번에는 바꾸지 않았다.
- Home 로딩 중 부제 2줄 때문에 생기는 약 48px 이동은 스켈레톤 부제 줄을 추가하면 줄일 수 있다(낮음).
