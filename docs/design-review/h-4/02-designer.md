# 02. designer 결과 — H-4 첫 화면 정보 위계(CTA·빈 상태·게스트 안내·로딩 높이) 디자인 명세

- 작성: designer / 2026-10-20
- 대상: `src/components/home/titleComponent.tsx`, `src/components/home/portfolioList.tsx`(로딩·오류·빈 상태 분기만). 추천안 기준 `src/routes/_authenticated/index.tsx`는 바꾸지 않는다.
- 표시 규칙: (코드 확인) 소스를 읽어 확인 / (계산값) 직접 계산 / (추정) 코드로만 짐작 / (가설) 라이브러리·브라우저 동작 미확인. **브라우저 실측은 하지 않았다.** 높이는 Tailwind 줄 높이(`text-sm` 20px, `text-xl` 28px, `text-3xl` 36px, `text-lg` 28px)와 한글 글자 폭 약 13~14px(추정)로 계산했다.
- designer.md 요약이 낡은 곳: 없음. 다만 요약의 "Card `rounded-lg`"와 Home 카드 컨테이너의 `rounded-xl`이 어긋나 있고(home.md 확인 사항 12, 미해결), 이 명세는 PortfolioList 안에서만 반경을 통일한다(3절 (d), 5.4절).

## 1. 요약

1. **"포트폴리오 만들기" CTA를 상태와 무관하게 제목 줄에 둔다.** 데스크톱(`md`+)은 제목 오른쪽 `Button`(default, `h-12`), 모바일은 제목 아래 `w-full`. 빈 상태 카드에서는 버튼을 빼서 CTA 중복을 없애고, 카드는 제목 + 한 줄 문구(약 126px)로 줄인다. 로딩 블록은 같은 틀(제목 + 40px 막대)로 만들어 높이를 맞춘다(허용 ±24px).
2. **게스트 안내의 "24시간 뒤 자동 삭제"는 사실이 아니다(차이 C).** 삭제 함수는 호출처가 0건이고 만료 시각을 읽는 곳도 없다(코드 확인). 사실에 맞게 "로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다"로 바꾸고, `bg-muted` 안내 상자(`role="note"`)로 올리는 것을 추천한다. **로그인 화면 `login.tsx` 75행에 같은 거짓 문구가 있다**(범위 밖, 3절 (c)).
3. **프로덕션에서는 모든 사용자가 게스트다.** 가입 경로가 게스트뿐이고 Google 로그인은 `NODE_ENV !== 'production'`에서만 켜진다(코드 확인). 그래서 차이 B(이름 문자열 판정, 세션 로딩 중 깜빡임)는 프로덕션 화면에 영향이 거의 없고 개발 환경의 비게스트 계정에서만 보인다. 판정 로직은 바꾸지 않는다(추천 g0).

높음 4개: H4-1(CTA), H4-2(게스트 안내 사실성·강조), H4-3(로딩 블록 높이·스피너), H4-4(빈 상태 카드).

## 2. 코드로 확인한 현재 상태 (코드 확인)

| 항목 | 현재 | 근거 |
|---|---|---|
| 레이아웃 | `PageContainer`(`gap-6 p-4 md:p-6 lg:p-8`, 최대 폭 1200px) 안에 `TitleComponent` → `PortfolioList` → `PortfolioPresets` → `TrendList` → 벤치마크 | `index.tsx` 15~26행, `pageContainer.tsx` 9행 |
| 제목 | `div.flex.flex-col.gap-1` > (`div.flex.items-center.gap-3` > `h1.text-3xl` + 게스트 `Badge secondary text-xs`) + 게스트 `p.text-sm.text-muted-foreground` "사용 정보는 24시간 이후 자동 삭제됩니다." | `titleComponent.tsx` 10~27행 |
| 게스트 판정 | `session?.user.name ?? ''`, `isGuest = !name \|\| name.includes('guest')`. `isPending` 미사용. `authClient`는 `createAuthClient()` 기본형이라 클라이언트 세션 타입에 `isGuest`가 있는지 불확실(추정, `inferAdditionalFields` 없음) | `titleComponent.tsx` 5~7행, `auth-client.ts` |
| 세션 출처 | 서버 `_authenticated.beforeLoad`가 이미 `getSessionFn()`으로 세션을 받아 route context(`{ session }`)에 넣는다. `TitleComponent`는 이것을 쓰지 않고 클라이언트 훅으로 다시 받는다 | `_authenticated.tsx` 7~12행 |
| 게스트 생성 | 이름 `guest-guest_{랜덤10}`, `isGuest: true`, `guestExpiresAt = 생성 + 24h` 기록. 비밀번호는 랜덤 32자이고 `guestLoginFn`은 `{ user }`만 돌려준다 → **사용자는 같은 게스트 계정으로 다시 로그인할 수 없다** | `authGuestService.server.ts` 22~44행, `guestAuthFn.ts` 9행 |
| **삭제는 일어나지 않음(차이 C)** | `clearGuestAccount` 호출처 0건(정의만 있음). `getGuestAccountInfo`(`isExpired` 계산)도 정의만 있고 호출처 없음. 세션 만료는 `expiresIn` 7일 | grep, `authGuestService.server.ts` 67·118행, `auth.ts` 23~29행, `research.md` 47행 |
| 로그아웃 | 사이드바 `LogOutIcon` 버튼(`aria-label="로그아웃"`) → `authClient.signOut()`. 로그인 화면은 "가입없이 시작하기"(새 게스트 생성)만 있다 → 로그아웃하면 이전 게스트 데이터에 다시 들어갈 방법이 없다 | `gnb.tsx` 37~38·103행, `login.tsx` 58~66행 |
| **같은 문구가 로그인 화면에도 있다** | "게스트 계정은 24시간 후 자동으로 삭제됩니다." `text-xs` | `login.tsx` 74~76행 |
| CTA | 0개일 때 빈 상태 카드에만 `Button size="lg"`(`h-14`) "포트폴리오 만들기"(`navigate({ to: '/backtesting' })`). 로딩·오류·목록 상태에는 없다 | `portfolioList.tsx` 25~27·113~122행 |
| 빈 상태 카드 | `rounded-xl p-10 gap-6 items-center`, 문구 `text-sm leading-relaxed max-w-xs`(일반론) + 버튼. 높이 약 208~230px (계산값, 문구 2~3줄 기준: 80+46~68+24+56+2). home.md의 "약 160px"과 다르다(관찰 값과 불일치, 추정) | `portfolioList.tsx` 114~122행 |
| 로딩 | `rounded-lg p-12` 박스 안에 `<CustomSpinner />`. **`CustomSpinner`에 크기 클래스가 없어 `border-2`만 있는 4×4px 점으로 보인다**(계산값: 내용 0 + 테두리 2×2). 박스 높이 약 102px (계산값: 96+4+2) | `portfolioList.tsx` 29~32행, `customSpinner.tsx` 11행 |
| 오류 | `rounded-lg p-12 border-destructive/20`, 제목 `text-destructive`(흰 배경 4.24:1, H-2 계산값, AA 미달) `h3`(위에 `h2` 없음), `error.message` 원문 노출, 재시도 수단 없음 | `portfolioList.tsx` 33~44행 |
| 반경 | 로딩·오류 `rounded-lg`, 목록·빈 상태 `rounded-xl` → 상태가 바뀔 때 모서리도 바뀐다 | 같은 파일 |
| 재시도 | `useGetPortfolios`는 `retry: 3`. 실패 판정까지 기본 지연(1s·2s·4s)이면 약 7초(계산값, 지연 기본값은 가설) 동안 로딩이 보인다. `staleTime` 5분이라 캐시된 재방문에는 로딩이 없다 | `useGetPortfolios.ts` 17~21행 |
| 확인 사항 8 | 첫 화면 "빈 카드·백틱" 후보: ① 위의 4×4 스피너 박스(빈 카드처럼 보임) ② H-5에서 제거된 추천 포트폴리오 티커 자리 스피너. 브라우저 미확인(가설). `TrendList`도 같은 `CustomSpinner`를 쓰므로 H-4 이후에도 남는다 | `trendList.tsx` 186행, 이 명세 14절 |
| `/backtesting` 이동 | `searchSchema`의 `id`·`presetId`가 optional이라 `<Link to="/backtesting">`에 search가 필요 없다. 전역 `a` 색(`#376cd5`)은 `@layer base`라 Button 유틸리티가 이긴다. 밑줄은 UA 기본값이라 `no-underline`이 필요하다 | `backtesting/index.tsx` 22~28행, `styles.css` 150·167~176행 |
| `Button asChild` + `Link` | 저장소에 선례 없음(`asChild`는 Radix 트리거에서만). `button.tsx`는 `Slot`을 쓰므로 동작할 것으로 본다(가설, 타입·렌더는 구현 후 확인) | grep `asChild` |
| `ui/alert.tsx` | 없다. 새 컴포넌트(shadcn add)는 만들지 않는다 | `src/components/ui/` 목록 |

## 3. 결정 지점 (안·장단점·추천 — 결정은 사용자 몫)

### (a) CTA 위치·크기·라벨

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| a1 (추천) | 제목 줄 오른쪽(`md`+), 모바일은 제목 줄 아래 `w-full`. `Button` default(`h-12`) "포트폴리오 만들기". **`TitleComponent` 안에 둔다**(세션 읽기 한 번, `index.tsx` diff 0) | 모든 상태에서 같은 자리. 세션·목록 상태와 무관. 확정 규칙(default `h-12`)과 같다. 변경 파일 2개 | `TitleComponent`가 제목 외 CTA도 맡는다(이름과 역할이 조금 어긋남) |
| a1' | a1과 같은 모양이지만 `index.tsx`에서 `TitleComponent`와 CTA를 `div`로 감싼다 | 컴포넌트 이름과 역할 일치 | 안내 상자도 같은 `isGuest`가 필요해 세션 훅을 두 곳에서 읽거나 props를 만들어야 한다 → 구조 증가. `index.tsx` 수정(벤치마크 부분은 불변이어야 함) |
| a2 | a1과 같되 `lg`(`h-14`) | 현행 빈 상태 CTA 크기와 같음, 더 눈에 띔 | 제목 줄이 56px로 커져 첫 화면이 더 밀림. 한 화면의 다른 버튼(`h-12`)과 어긋남 |
| a3 | CTA를 "내 포트폴리오" 카드 머리글 오른쪽(`size="sm"`)에 | 맥락상 자연스러움 | 로딩·오류 때 카드가 대체되며 CTA 위치·유무가 상태마다 달라진다("항상 노출" 목표와 충돌) |
| a4 | 현행 유지(0개일 때만) | 변경 없음 | 기존 사용자는 Home에서 만들기 진입점이 없다(home.md 문제 1) |

라벨은 현행 "포트폴리오 만들기" 유지를 추천한다. `/portfolio` 화면 빈 상태는 "포트폴리오 생성하기"(`components/portfolio/portfolioList.tsx` 22행)로 어긋나 있으나 다른 화면이라 이번에 바꾸지 않는다(추가 제안).

추천: a1.

### (b) 빈 상태 카드 축소 정도와 문구

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| b1 (추천) | 카드는 유지하고 **제목 `h2 "내 포트폴리오"` + 한 문단**으로 줄인다. 버튼 없음. 높이 106~146px(계산값, 문구 1~3줄). 제목은 로딩·오류·목록 상태와 같은 `h2`로 고정 | 상태가 바뀌어도 제목이 그대로라 로딩 높이와 맞추기 쉽다. 제목 구조가 일정. 약 60~120px 절약 | 첫 방문자에게 빈 카드 한 장이 남는다 |
| b1' | b1과 같되 제목을 home.md 안대로 "아직 만든 포트폴리오가 없어요"로 바꾼다(본문은 시작 안내) | 문구 전달이 더 직접적 | 상태마다 `h2` 텍스트가 달라 로딩 블록에 제목을 미리 넣을 수 없다(로딩 시 임시 제목이 필요) |
| b2 | 카드를 없애고 문구도 없앤다(추천 포트폴리오가 바로 위로) | 첫 화면 이득이 가장 크다(약 150px) | 로딩 블록(126px)이 결과 때 0px로 사라져 큰 레이아웃 이동이 생긴다. 로딩 블록도 없애면 반대로 기존 사용자에게 목록이 늦게 끼어들어 이동이 생긴다. CLS 목표와 충돌 |
| b3 | 현행(버튼 포함) | 변경 없음 | CTA가 제목 줄과 중복, 카드 약 208~230px |

추천: b1.

첫 화면 효과는 크지 않다(계산값, 800×600 게스트·0개 기준 추천 포트폴리오 카드 위쪽 y): 현재 약 339~362px, 안 b1 약 306~346px → **데스크톱은 약 16~33px 위로**. 375×667은 CTA가 제목 아래 별도 줄(48+16px)로 들어가고 안내 상자가 커져 현재 약 354px, 안 약 370~410px → **모바일은 약 16~56px 아래로** 간다. 이번 변경의 가치는 "첫 화면 높이 절약"이 아니라 "CTA가 항상 있고 안내가 읽히며 로딩이 덜 튄다"이다.

### (c) 게스트 안내: 문구의 사실성과 강조 방식

사실(코드 확인): 24시간 뒤 삭제는 구현돼 있지 않다. 실제로 일어나는 일은 "로그아웃하거나 세션이 끝나면(쿠키 삭제, 7일 세션 만료. 갱신 방식은 가설) 같은 게스트 계정으로 다시 들어갈 수 없다"이다. 데이터는 DB에 남아 있지만 사용자는 접근할 수 없다.

| 안 | 문구 | 사실 여부 | 장단점 |
|---|---|---|---|
| c1 | "게스트 계정입니다. 저장한 포트폴리오는 24시간 뒤 자동 삭제됩니다." | **거짓**(삭제 없음). 사용자는 데이터가 지워진다고 믿는다 | 현재 약속과 같아 정책 변경이 없다. 그러나 사실이 아닌 내용을 더 눈에 띄게 만든다 |
| c2 (추천) | "게스트 계정입니다. 로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다." | 사실(로그아웃·쿠키 삭제 후 재로그인 경로 없음, 코드 확인) | 행동(로그아웃·지우기)과 결과(다시 볼 수 없음)를 말해 정확하다. "언제 삭제"는 말하지 않으므로 나중에 삭제를 구현해도 틀리지 않는다. 시간 정보가 없다 |
| c3 | c1 문구를 유지하고 **삭제 기능을 구현**한다 | 구현 후 사실 | 범위 밖 로직(파괴적 삭제·스케줄러·`isExpired` 호출). 별도 결정과 작업이 필요하다. 구현 전까지는 c1과 같은 문제 |
| c4 | "게스트 데이터는 일정 시간 뒤 삭제될 수 있습니다." | 모호(삭제가 없으므로 사실상 약속 불이행) | 약속을 흐리게 하지만 실제 동작(접근 불가)을 알려 주지 못한다 |

추천: c2. c3을 고르면 구현이 끝나 삭제가 실제로 일어나는 것을 확인한 뒤 c1 문구로 바꾼다(5.2절에 두 문구를 모두 적었다). **`login.tsx`의 같은 문구는 이 명세 범위 밖이다.** c2만 Home에 적용하면 두 화면의 말이 달라지므로, 사용자가 로그인 화면 한 줄 수정(예: "게스트 계정은 로그아웃하거나 브라우저 데이터를 지우면 다시 열 수 없습니다.")을 같은 작업에 넣을지 정해 달라. 넣으면 `login.tsx`가 작업 단위에 추가된다(11절).

강조 방식:

| 안 | 내용 | 추천 |
|---|---|---|
| e1 (추천) | `bg-muted rounded-lg px-4 py-3 text-sm text-foreground` 상자 + lucide `Info`(`size-4`, `aria-hidden`), `role="note"`. 새 컴포넌트·토큰 없음. 글자 대 배경 15.5:1(계산값) | 기본 |
| e2 | `ui/alert.tsx` 신설(shadcn) | 비추천: 새 컴포넌트, 사용처 1곳 |
| e3 | 현행 `text-sm text-muted-foreground` 문단을 `text-foreground`로만 | 최소 변경이나 강조가 약하다(7.04:1은 충분하지만 시선이 가지 않음) |

`role="alert"`·`aria-live`는 쓰지 않는다(페이지를 열 때마다 읽힌다). `role="note"`로 정적 보조 정보임을 알린다.

### (d) M-3(같은 `portfolioList.tsx`의 목록 분기)을 같이 할지

| 안 | 내용 | 추천 |
|---|---|---|
| d1 (추천) | **분리.** 이 명세는 `portfolioList.tsx`의 로딩·오류·빈 상태 분기만 바꾸고 목록 분기(`portfolios.length > 0`)는 줄 단위로 불변. M-3은 H-4 뒤 별도 명세 | 파일은 같지만 diff가 분기별로 나뉘어 리뷰어가 "목록 분기 불변"을 판정할 수 있다 |
| d2 | 묶는다. 변경 목록은 13절 | 한 번에 끝나지만 위험이 크다(13절) |

### (e) 확인 사항 8(첫 화면 빈 카드·백틱)을 다룰지

| 안 | 내용 | 추천 |
|---|---|---|
| e1 (추천) | **H-4 브라우저 확인에 끼워 넣는다.** 구현 전·후 한 번씩 14절 절차로 재현하고, 원인 후보 ①(4×4 스피너)이 맞는지 기록한다. 판정 기준은 14절. H-4 합격 조건에는 "PortfolioList 구간"만 넣는다 | 코드 변경 없이 근거가 남는다. `TrendList` 구간은 M-2로 이관 |
| e2 | 별도 작업으로 뺀다 | H-4 로딩 변경으로 원인의 한 축(①)이 사라지므로 따로 재현할 가치가 줄어든다 |
| e3 | 다루지 않는다 | 확인 사항 8이 계속 열려 있다 |

### (f) PortfolioList 오류 카드를 H-3 벤치마크 오류 카드 형식으로 통일할지 (차이 A)

| 안 | 내용 | 추천 |
|---|---|---|
| f1 (추천) | 통일: `role="alert"`, 제목 `text-foreground`(대비 17.1:1, 계산값), 원문 비노출 "잠시 후 다시 시도해 주세요.", `Button size="sm" variant="outline"` "다시 시도"(`refetch`), 카드 안 `h2 "내 포트폴리오"` 아래 `h3` | 대비 미달 해소, 서버 오류 문구 노출 제거, 재시도 수단 추가, 제목 레벨 정상화 |
| f2 | 색만 `text-foreground`로 고치고 나머지 유지 | 재시도 수단·원문 노출이 남는다 |
| f3 | 현행 유지 | 대비 4.24:1(AA 미달) |

`refetch`는 `useGetPortfolios`가 반환하는 `useQuery` 결과에 이미 있다(코드 확인). 훅 수정은 없다.

### (g) 게스트 판정(차이 B)의 화면 영향과 바꿀지

| 안 | 내용 | 화면 영향 | 추천 |
|---|---|---|---|
| g0 (추천) | 판정 유지(`!name \|\| name.includes('guest')`). 이번 범위에서 로직 변경 없음 | 프로덕션은 모두 게스트라 세션 로딩 전·후 화면이 같다(이동 0). **개발 환경의 비게스트(Google) 계정**은 세션 도착 전 게스트 배지·안내가 보였다가 사라진다(안내 상자 높이만큼 이동, 추정). 이름에 `guest`가 들어간 비게스트도 게스트로 표시된다 | 기본 |
| g1 | 세션 로딩 중(`isPending`)에는 게스트 UI를 숨긴다 | 비게스트 개발 계정의 깜빡임은 사라지지만, **프로덕션 모든 사용자가 안내 상자가 늦게 끼어드는 이동을 겪는다**(상자 높이 64~84px, 계산값). g0보다 나쁘다 | 비추천 |
| g2 | `Route.useRouteContext().session.user.isGuest`(서버가 이미 받은 값)로 판정 | 깜빡임·이름 오판정이 모두 사라진다(SSR 첫 페인트부터 정확). 단 **판정 출처 변경 = 로직 변경**(범위 밖)이고 `TitleComponent` 시그니처·타입 확인이 필요하다 | 별도 작업으로 제안 |

g2를 하려면 `isGuest`가 route context 세션 타입에 나타나는지 확인이 필요하다(가설: 서버 `auth.api.getSession`은 `additionalFields`를 타입에 포함, 클라이언트 `authClient`는 포함하지 않음, 추정).

### (h) 그 외 결정 지점

| 항목 | 안 | 추천 |
|---|---|---|
| 로딩 블록 기준 높이 | h1) 빈 상태 카드 높이(약 126px)에 맞춘다 / h2) 목록 1행(약 200px, 계산값)에 맞춘다 | h1. 첫 방문자 화면이 H-4의 초점이다. 목록 상태로 바뀔 때의 이동은 기록만 한다(8절). 재방문은 5분 캐시라 로딩이 보이지 않는다 |
| 카드 반경 | PortfolioList 안 4상태 모두 `rounded-xl`(이웃 카드와 같음) / 모두 `rounded-lg`(확정 규칙) | `rounded-xl` 유지. 이유: `rounded-lg`로 바꾸면 이웃인 추천 포트폴리오 카드(H-5)·벤치마크 래퍼(H-3)와 어긋나고, 두 파일은 건드릴 수 없다. 전체 통일은 확인 사항 12·M-3에서 |
| 제목 `h1` 문구 | "안녕하세요" 유지 / 날짜 등 추가 | 유지. 날짜는 home.md에서도 낮음이고 요구된 해결 대상이 아니다 |
| 로딩 접근성 | `role="status"` + `sr-only` 문구(H-3 로딩과 같은 형식) | 채택 |
| 스켈레톤 모션 | `animate-pulse`에 `motion-reduce:animate-none` 추가 | 채택(H-3 로딩에는 없지만 새 코드이므로 넣는다. H-3 파일은 건드리지 않는다) |

## 4. 문제 목록

| ID | 위치 | 문제 | 사용자 영향 | 개선 | 우선순위 | 난이도 |
|---|---|---|---|---|---|---|
| H4-1 | `portfolioList.tsx` 빈 분기, `titleComponent.tsx` | CTA가 0개일 때만 보인다(로딩·오류·목록 상태에 없음) | 기존 사용자는 Home에서 만들기 진입점이 없다 | 제목 줄 CTA 상시 노출(5.1) | 높음 | 컴포넌트 구조 |
| H4-2 | `titleComponent.tsx` 22~26행 | 안내가 작은 회색 글씨이고 "24시간 뒤 자동 삭제"는 **사실과 다르다**(차이 C) | 지워진다고 믿거나, 실제 위험(로그아웃 후 접근 불가)을 놓친다 | 안내 상자 + 사실 문구(5.2) | 높음 | 컴포넌트 구조 + 제품 결정 |
| H4-3 | `portfolioList.tsx` 29~32행 | 로딩이 4×4px 점만 있는 `p-12` 박스(약 102px) → 결과(빈 208~230 / 목록 약 200+)와 높이 차 100px 이상 | 로딩 중 빈 카드처럼 보이고 아래 카드가 크게 밀린다 | 제목 포함 스켈레톤 126px(5.3) | 높음 | 컴포넌트 구조 |
| H4-4 | `portfolioList.tsx` 113~122행 | 빈 상태 카드가 큼(약 208~230px)이고 CTA·일반론 문구 중복 | 첫 화면이 낭비되고 할 일이 두 곳에 있다 | 제목 + 한 줄 문구 카드(5.3) | 높음 | 컴포넌트 구조 |
| H4-5 | `portfolioList.tsx` 33~44행 | 오류 제목 `text-destructive`(4.24:1), `error.message` 원문, 재시도 없음, `h2` 없이 `h3` | 대비 미달, 내부 오류 문구 노출, 복구 수단 없음 | H-3 오류 카드 형식(5.3) | 중간 | 컴포넌트 구조 |
| H4-6 | `titleComponent.tsx` 11~20행 | 긴 이름에서 `h1`과 배지가 줄바꿈될 때를 고려하지 않는다 | 모바일에서 긴 이름이 배지를 밀어낼 수 있음(추정) | `flex-wrap`, `min-w-0`, `break-words`(5.1) | 중간 | 스타일 |
| H4-7 | `portfolioList.tsx` | 상태별 모서리(`rounded-lg`/`rounded-xl`)가 다르다 | 로딩→결과 전환 때 카드 모양이 바뀐다 | PortfolioList 4상태 `rounded-xl` 통일(5.4) | 낮음 | 스타일 |

## 5. 화면 구조 명세

### 5.1 `titleComponent.tsx` — 제목 줄과 CTA

import: `Link`(`@tanstack/react-router`), `Info`(`lucide-react`), `Button`(`../ui/button`) 추가. 기존 `authClient`·`Badge` 유지. **`useSession`·`isGuest` 판정 코드는 한 글자도 바꾸지 않는다**(g0).

```
<div className="flex flex-col gap-4">                                          // 제목 영역 전체 (기존 gap-1 → gap-4)
  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">   // 제목 줄
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">         // h1 + 배지
      <h1 className="min-w-0 break-words text-3xl font-medium text-foreground tracking-tight">
        {isGuest ? '안녕하세요' : `${name}님, 안녕하세요`}
      </h1>
      {isGuest && <Badge variant="secondary" className="text-xs">게스트</Badge>}
    </div>
    <Button asChild className="w-full no-underline focus-visible:ring-ring md:w-auto md:shrink-0">
      <Link to="/backtesting">포트폴리오 만들기</Link>
    </Button>
  </div>
  {isGuest && ( 안내 상자 — 5.2 )}
</div>
```

- CTA: `Button`은 `variant`·`size`를 주지 않는다(default = `bg-primary text-primary-foreground`, `h-12 px-6`, `rounded-full`). `size="lg"`는 쓰지 않는다. 링크라 `<a href="/backtesting">`로 렌더되어 새 탭 열기·링크 의미가 맞다(이동이므로).
- `no-underline`: UA 기본 밑줄 제거(전역 `a`는 밑줄을 끄지 않는다, 코드 확인). 글자색은 `@layer base`의 `a { color }`보다 Button 유틸리티가 이기므로 흰색 유지(가설, 브라우저 확인).
- `focus-visible:ring-ring`: 기본(`ring-ring/50`)은 흰 배경 위 약 2.25:1(계산값)이라 약하다. `twMerge`가 뒤의 클래스를 이기게 한다(가설: `cn` = `twMerge`). 불투명 `--ring #494fdf`는 흰 배경 대비 6.05:1(계산값).
- 색 대비: 버튼 글자 `#ffffff` 대 `#494fdf` 6.05:1, 호버(`bg-primary/90`) 약 4.98:1(계산값, 근사). 모두 AA.
- 반응형: 모바일(`md` 미만)은 세로로 쌓여 제목 줄 아래에 `w-full`(폭 = 컨테이너 폭 343px@375, 계산값). `md`+는 가로 배치, `justify-between`으로 CTA가 오른쪽 끝, `md:w-auto md:shrink-0`로 버튼 폭은 글자 폭(약 170px, 추정) 그대로.
- `h1` 줄: `flex-wrap gap-x-3 gap-y-1`로 배지가 줄바꿈을 허용하고, `min-w-0 break-words`로 긴 이름이 부모 폭을 넘지 않게 한다(가설: `break-words`가 이 Tailwind v4 설정에서 `overflow-wrap: break-word`). `h1` 크기 `text-3xl`는 유지(모바일 축소 없음, 375에서 "안녕하세요"+배지는 약 206px로 한 줄, 계산값).
- 접근성: 읽기 순서는 `h1`(+배지 텍스트) → CTA 링크 → 안내. 첫 Tab 정지점(`main` 안)이 CTA다. 접근성 이름은 보이는 문구와 같다("포트폴리오 만들기", WCAG 2.5.3). `aria-label`을 따로 주지 않는다.
- 세션 로딩 중(g0): 판정 때문에 게스트 화면이 먼저 보인다. **CTA는 `session`과 무관하게 항상 같은 모양**이다.

### 5.2 `titleComponent.tsx` — 게스트 안내 상자(c2·e1 추천)

```
{isGuest && (
  <div role="note" className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground">
    <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
    <p>
      <span className="font-medium">게스트 계정입니다.</span>{' '}
      로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다.
    </p>
  </div>
)}
```

- 글자 `text-foreground`(#191c1f) 대 `bg-muted`(#f4f4f4): 15.5:1(계산값). `rounded-lg`는 Card 반경 규칙과 같다. 새 토큰·컴포넌트 없음. `border`는 두지 않는다(정보는 글자가 담고 배경은 장식).
- `mt-0.5`: 아이콘(16px)을 첫 줄(20px) 중앙에 맞추는 정렬값(첫 줄 20px − 16px = 4px의 절반 2px).
- 크기(계산값): 800px에서 안내 문구 약 1~2줄(20~40px) + `py-3` 24px = 44~64px. 375px에서 안쪽 폭 약 287px, 약 3줄(60px) + 24 = 84px.
- c1/c3(사용자가 삭제 유지를 고르는 경우) 문구: `게스트 계정입니다.`(굵게) + ` 저장한 포트폴리오는 24시간 뒤 자동 삭제됩니다.` 구조·클래스는 같다. 삭제가 실제로 일어나는 것을 확인한 뒤에만 쓴다.
- 비게스트: 상자 없음.

### 5.3 `portfolioList.tsx` — 상태 분기 (목록 분기는 불변)

import 정리: 제거 `useNavigate`, `CustomSpinner`, `handleMoveToCreatePortfolio`, 빈 상태용 `Button` 사용(단, 오류 카드의 `Button`은 남는다). 유지: `useGetPortfolios`(옵션 `{}` 그대로), `useGetEtfInfos`, `formatUsd`, `Link`, `CustomTooltip`, **목록 분기 JSX 전체(현재 45~112행)**. `refetch`를 `useGetPortfolios` 결과에서 추가로 꺼낸다. `navigate` 변수는 쓰이지 않으므로 지운다.

공통 틀(로딩·오류·빈 상태): 바깥 `div`는 `flex w-full flex-col rounded-xl border border-border bg-card p-6`에 상태별 `gap`을 붙이고, 첫 자식은 항상 같은 제목이다.

```
<h2 className="text-xl font-medium text-foreground tracking-tight">내 포트폴리오</h2>
```

**로딩**(`isLoading`)

```
<div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
  <h2 …>내 포트폴리오</h2>
  <div role="status" className="h-10 w-full max-w-md rounded-lg bg-muted animate-pulse motion-reduce:animate-none">
    <span className="sr-only">내 포트폴리오를 불러오는 중입니다</span>
  </div>
</div>
```

- 높이(계산값): 패딩 24+24 + 제목 28 + gap 8 + 막대 40 + 테두리 2 = **126px**, 폭과 무관하게 고정. 막대 40px는 빈 상태 문구 2줄(20px×2)과 같다.
- 막대는 H-3 로딩과 같은 형식(`role="status"`, `bg-muted`, `animate-pulse`, `sr-only` 문구). 스피너는 쓰지 않는다.

**오류**(`error`, H-3 오류 카드 형식 f1)

```
<div className="flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-6">
  <h2 …>내 포트폴리오</h2>
  <div role="alert" className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center">
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold text-foreground">내 포트폴리오를 불러올 수 없습니다</h3>
      <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
    </div>
    <Button size="sm" variant="outline" onClick={() => refetch()}>다시 시도</Button>
  </div>
</div>
```

- `error.message`를 화면에 쓰지 않는다. 제목 `text-foreground` 대 흰 배경 17.1:1(계산값). `border-destructive/20`은 H-3과 같은 테두리(정보를 담지 않는 장식).
- 높이(계산값): 안쪽 상자 48(패딩)+28+4+20+16+36+2 = 154. 바깥 24+28+16+154+24+2 ≈ **248px**(제목 한 줄일 때). 375px에서 제목 `h3`(18px 세미볼드)이 안쪽 폭 약 243px을 넘어 2줄이면 +28px ≈ 276px(추정). 오류는 예외 상황이라 CLS 기준에서 뺀다(8절).
- 재시도(가설): 데이터가 한 번도 없었던 쿼리는 재시도 시 `pending`으로 돌아가 로딩 블록이 다시 보인다(TanStack Query v5 동작, 미확인). 안 보이면 버튼 클릭에 반응이 없어 보이므로 14절 확인 항목으로 둔다.

**빈 상태**(오류·로딩이 아니고 `portfolios`가 없거나 길이 0)

```
<div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
  <h2 …>내 포트폴리오</h2>
  <p className="text-sm text-muted-foreground">
    아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접 만들어 보세요.
  </p>
</div>
```

- 버튼 없음(CTA는 5.1). 문구 대비 `text-muted-foreground` 대 흰 카드 7.04:1(계산값).
- 높이(계산값): 24+24 + 28 + 8 + 20×줄 수 + 2 = 86 + 20×줄 수 → 1줄 106 / 2줄 126 / 3줄 146px.
- "아래 추천 포트폴리오"는 바로 아래 카드를 가리킨다(`PortfolioPresets`가 이 카드 다음, `index.tsx` 19행).

**목록**: 현행 유지(M-3 제외). 안쪽 `h2`(47행)는 이미 같은 문구 "내 포트폴리오"이므로 제목은 4개 상태에서 모두 같다.

### 5.4 반경·간격 일관성

| 상태 | 바깥 클래스 |
|---|---|
| 로딩 | `flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6` |
| 오류 | `flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-6` |
| 빈 상태 | `flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6` |
| 목록(불변) | `flex flex-col w-full gap-6 bg-card rounded-xl border border-border p-6` |

바깥 반경·테두리·패딩이 4상태에서 같다. 안쪽 요소(스켈레톤 막대, 오류 상자)만 `rounded-lg`다.

## 6. 상태별 표

### 6.1 제목 영역(세션 × 게스트 여부) — CTA는 모든 행에서 같다

| 상태 | h1 | 배지 | CTA | 안내 상자 | 높이 800px / 375px (계산값) |
|---|---|---|---|---|---|
| 세션 로딩 중(어떤 사용자든) | `안녕하세요`(g0: 이름이 비어 게스트로 판정) | 게스트 | 보임, 정상 | 보임 | 128 / 200 |
| 게스트 확정 | `안녕하세요` | 게스트 | 보임 | 보임 | 128 / 200 |
| 비게스트 확정(개발 환경 Google 등) | `{이름}님, 안녕하세요` | 없음 | 보임 | 없음 | 48 / 100 |
| (참고) 세션 로딩→비게스트 전환 | 문구·배지·안내 변화, 안내 상자 높이(64/84)만큼 아래 카드 이동 | | | | 개발 환경 한정(추정) |

계산: 800px = CTA 48 + gap 16 + 안내 64(2줄) = 128. 375px = h1 줄 36 + 16 + CTA 48 + 16 + 안내 84(3줄) = 200. 비게스트 800px = 48(CTA가 행 높이를 정함), 375px = 36+16+48 = 100. 줄 수는 추정이다(실측 필요).

### 6.2 내 포트폴리오 카드(포트폴리오 상태) — 게스트 여부와 무관

| 상태 | 카드 내용 | CTA | 빈 상태·안내 | 높이 (계산값) |
|---|---|---|---|---|
| 로딩 | `h2` + 막대 `role="status"` | 제목 줄에 있음 | 없음 | 126 (고정) |
| 오류 | `h2` + 오류 상자(`role="alert"`, 다시 시도) | 제목 줄에 있음 | 없음 | 약 248(375px는 최대 276) |
| 0개 | `h2` + 한 문단 | 제목 줄에 있음(카드 안에는 없음) | 있음 | 106~146 |
| 1개 이상 | 현행 목록 | 제목 줄에 있음 | 없음 | 약 200 + 112×(n−1), n=1 약 200 (추정, 행 약 96px + 간격 16px 기준 계산) |

### 6.3 조합 요약 (사용자가 보는 것)

| 포트폴리오 \ 사용자 | 게스트(프로덕션 전원) | 비게스트(개발 환경) |
|---|---|---|
| 로딩 | 제목 줄(배지·안내 포함) + 126px 스켈레톤 | 제목 줄(안내 없음) + 126px 스켈레톤 |
| 오류 | 제목 줄 + 오류 상자. 안내는 보임 | 제목 줄 + 오류 상자 |
| 0개 | 제목 줄 + 한 문단 카드. 안내는 보임 | 제목 줄 + 한 문단 카드 |
| 1개 이상 | 제목 줄 + 목록. 안내는 보임 | 제목 줄 + 목록 |

세션 로딩 중에는 위 표의 "게스트" 열처럼 보인다(g0).

## 7. 문구 확정안

| 위치 | 확정 문구(추천안) | 대안(안 선택 시) |
|---|---|---|
| CTA | `포트폴리오 만들기` | — |
| 게스트 안내(굵게) | `게스트 계정입니다.` | — |
| 게스트 안내(본문, c2) | `로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다.` | c1·c3: `저장한 포트폴리오는 24시간 뒤 자동 삭제됩니다.` |
| 게스트 배지 | `게스트`(변경 없음) | — |
| 카드 제목 | `내 포트폴리오`(4상태 공통) | b1': 빈 상태 제목만 `아직 만든 포트폴리오가 없어요` |
| 빈 상태 본문 | `아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접 만들어 보세요.` | b1': `아래 추천 포트폴리오로 시작하거나, 직접 종목과 비중을 정해 과거 성과를 확인해 보세요.` |
| 로딩 sr-only | `내 포트폴리오를 불러오는 중입니다` | — |
| 오류 제목 | `내 포트폴리오를 불러올 수 없습니다` | — |
| 오류 본문 | `잠시 후 다시 시도해 주세요.` | — |
| 오류 버튼 | `다시 시도` | — |
| 로그인 화면(범위 밖, 결정 필요) | 현행 `게스트 계정은 24시간 후 자동으로 삭제됩니다.` | 예: `게스트 계정은 로그아웃하거나 브라우저 데이터를 지우면 다시 열 수 없습니다.` |

원문 오류 메시지(`error.message`)는 화면에 쓰지 않는다.

## 8. CLS 기준

대상: `내 포트폴리오` 카드(로딩 → 결과)와 그 아래 카드의 위치.

| ID | 기준 | 허용치 | 근거 |
|---|---|---|---|
| CLS-1 | 로딩 카드 높이 | 126px ±2, **800px·375px 모두 같다** | 5.3절 계산(폭과 무관한 고정 높이) |
| CLS-2 | 0개 결과 카드 높이와 로딩 카드 높이의 차 | **≤ 24px**(한 줄 20px + 오차 4px) | 빈 상태 106~146px(1~3줄), 로딩 126px → 최대 차 20px(계산값) |
| CLS-3 | 로딩 → 0개 결과 전환 시 아래 `추천 포트폴리오` 카드 윗변의 세로 이동 | ≤ 24px | CLS-2와 같다 |
| CLS-4 | 로딩 → 목록 결과(1개 이상) | **허용치 없음, 기록만**. n=1이면 약 +74px(계산값 200−126) | 목록 길이를 알 수 없고 재방문은 캐시(5분)라 로딩이 보이지 않는다. (h) h1 안 |
| CLS-5 | 제목 영역: 세션 로딩 → 확정(게스트) | 높이 변화 0px(g0: 같은 게스트 화면) | 6.1절 |
| CLS-6 | 제목 영역: 세션 로딩 → 확정(비게스트) | 개발 환경 한정, 기록만 | g0의 알려진 한계 |
| CLS-7 | 오류 상태 | 제외(예외 상황) | |

측정 방법(DevTools):

1. 카드 찾기(콘솔):
   ```js
   const card = (t) => [...document.querySelectorAll('h2')].find(h => h.textContent.trim() === t)?.closest('div.rounded-xl')
   card('내 포트폴리오').getBoundingClientRect().height
   card('추천 포트폴리오').getBoundingClientRect().top
   ```
2. 로딩 구간 만들기: Network 탭 → Throttling → Custom(지연 약 5000ms) 또는 `Slow 4G` + "Disable cache", 페이지 새로고침 직후 위 콘솔 값을 읽는다(로딩 값). 로딩이 끝난 뒤 다시 읽는다(결과 값). 800px(창 폭 800)·375px(Device toolbar 375)에서 각각. 쿠키는 지우지 않는다(세션 유지).
3. 0개 결과를 만들려면 게스트로 새로 로그인한 직후(포트폴리오 저장 전) 확인한다.
4. 보조(선택, 가설: Chrome 전용): Performance 패널에서 새로고침 기록 → Experience 트랙의 Layout Shift 항목 중 `내 포트폴리오` 카드 아래 노드가 소스로 나온 항목의 값. 수치 상한(계산값): 24px 이동은 600px 높이 뷰포트의 4%라 점수 ≤ 0.04.

## 9. 테스트로 옮길 예시 표

**없음.** 이번 변경은 새 순수 함수를 만들지 않는다(문구 상수·조건 렌더링뿐). `isGuest` 판정은 바꾸지 않으므로 기존 판정에 새 테스트를 요구하지 않는다. 판정은 브라우저·grep·접근성 트리로 한다(12절). 구현자가 `isGuest` 계산을 별도 함수로 뽑으면 안 된다(g0, 로직 변경 금지). 입력 → 기대 출력은 6.1·6.2절 표를 수동 확인표로 쓴다.

## 10. 800px·375px 검증 기준

**카드 단위** 판정이며 페이지 `scrollWidth`는 M-2 요인이 섞이므로 제외한다(h-3·h-5와 같은 원칙). 측정 대상은 ① 제목 영역(`h1`의 조상 `div.flex.flex-col.gap-4`) ② `내 포트폴리오` 카드. 800px는 창 폭 800, 사이드바 폭 때문에 카드 폭이 달라질 수 있으므로(추정, H-1) 폭 값이 아니라 조건(한 줄·넘침 없음)으로 판정한다.

```js
const h1 = document.querySelector('h1')
const area = h1.closest('div.flex-col')            // 제목 영역(가장 가까운 flex-col 조상)
const cta = [...document.querySelectorAll('main a')].find(a => a.textContent.trim() === '포트폴리오 만들기')
const note = document.querySelector('[role="note"]')
```

| 기준 | 800px 통과 조건 | 375px 통과 조건 | 측정 방법 |
|---|---|---|---|
| CTA 존재·크기 | `cta` 높이 48px, `getComputedStyle(cta).borderRadius`가 `9999px` 계열(rounded-full) | 같음 | 콘솔, Computed |
| CTA 배치 | CTA 윗변 < `h1` 아랫변(같은 줄), CTA 오른쪽 끝 ≈ 제목 영역 오른쪽 끝(±1), 수직 중심이 `h1` 줄 중심과 ±2px | CTA 윗변 ≥ `h1` 줄 아랫변 + 15px(`gap-4`). 폭 = 제목 영역 폭(±1px, 약 343px) | `getBoundingClientRect()` |
| CTA 글자·밑줄 | 글자색 `rgb(255, 255, 255)`, `text-decoration-line: none` | 같음 | Computed |
| 제목 영역 가로 넘침 | `area.scrollWidth <= area.clientWidth` | 같음 | 콘솔 |
| h1 줄 | `h1`과 배지가 한 줄(두 요소의 `top` 차 ≤ 6px). 이름이 긴 비게스트는 `h1`이 `min-w-0`으로 줄바꿈 | "안녕하세요"+배지 한 줄(약 206px). 긴 이름은 배지가 아래 줄로 가도 허용, `h1.scrollWidth <= h1.clientWidth` | 콘솔·스크린샷 |
| 안내 상자 | 높이 44~64px(1~2줄), 넘침 없음, 아이콘·글자 겹침 없음 | 높이 ≤ 104px(최대 4줄), 넘침 없음 | 콘솔 |
| 안내 글자 대비 | 글자 `rgb(25, 28, 31)` on `rgb(244, 244, 244)` | 같음 | Computed |
| 카드 가로 넘침 | `card.scrollWidth <= card.clientWidth`(로딩·0개·오류) | 같음(`clientWidth ≈ 293`, 계산값) | 콘솔 |
| 로딩 카드 | 높이 126±2 | 126±2 | CLS-1 |
| 빈 상태 카드 | 높이 106~146, 문구 글자 14px, 카드 안 `button`·`a` 0개 | 높이 106~146 | 콘솔 |
| 오류 카드 | 안쪽 `[role=alert]`이 카드 안에 들어가고 가로 넘침 없음, 버튼 높이 36px | 같음. 제목이 2줄로 바뀌어도 허용(넘침 없음) | 콘솔 |
| 텍스트 겹침 | 없음 | 없음 | 스크린샷 |
| 터치 영역 | CTA 높이 ≥ 44px | CTA 높이 ≥ 44px, 폭 전체 | 콘솔 |

## 11. 구현 작업 단위 (파일 단위, 같은 파일 두 작업 금지)

| 순서 | 작업 | 수정 파일 | 의존 | 내용 |
|---|---|---|---|---|
| 1 | 제목 영역 | `src/components/home/titleComponent.tsx` | 없음 | 5.1·5.2절. 세션 읽기·판정 줄 불변 |
| 2 | 내 포트폴리오 상태 분기 | `src/components/home/portfolioList.tsx` | 없음 | 5.3·5.4절. 목록 분기 줄 불변 |
| 3 | 리뷰어 교차 검토 | (수정 없음) | 1, 2 | 12절 표 |

- 1과 2는 서로 다른 파일이며 서로 export를 쓰지 않아 **병렬 가능**.
- 추천안(a1) 기준 `src/routes/_authenticated/index.tsx`는 **수정하지 않는다**. a1'을 고르면 `index.tsx`가 추가되며, 이때도 벤치마크 `div`(22~25행)는 한 글자도 바꾸지 않는다.
- (c)에서 로그인 화면 문구를 같이 고치기로 하면 `src/routes/login.tsx` 75행(문구 한 줄)을 작업 4로 추가한다(사용자 결정 필요).
- 수정 금지: `src/components/ui/*`(button·badge 포함), `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/server/**`, `src/lib/hooks/**`(`useGetPortfolios` 포함), `src/components/home/portfolioPresets*`, `trendList.tsx`, `benchmarkCharts*`, `benchmarkChartModel*`, `benchmarkReturnTable.tsx`, `src/components/spinner/customSpinner.tsx`, `src/lib/utils.ts`, `src/styles.css`, `src/routes/**`(위 예외 제외).
- **멈추고 사용자에게 묻는 조건**: (1) 수정 금지 파일을 바꿔야 풀리는 문제를 만났을 때(예: `Button asChild`에 `Link`를 넣으면 타입 오류가 나서 `button.tsx` 수정이 필요해 보일 때는 `<Link className={buttonVariants(...)}>` 같은 대안을 쓰기 전에 보고, `ui/*`는 건드리지 않는다) (2) 게스트 판정·세션·서버 로직 변경이 필요해 보일 때(g1·g2 선택 포함) (3) 새 토큰·새 색·새 컴포넌트(`Alert` 등)가 필요할 때 (4) `useGetPortfolios`에서 `refetch`가 반환되지 않는 등 훅 수정이 필요할 때 (5) (c)에서 c1/c3를 고르면서 삭제 기능 구현이 필요해질 때 (6) `pnpm check`가 이 두 파일 밖의 오류로 실패할 때 (7) 목록 분기 줄을 바꿔야 하는 일이 생길 때(M-3 범위).

## 12. 검증 체크리스트 (리뷰어용)

판정은 "통과 조건"을 그대로 만족하면 통과, 하나라도 어긋나면 실패. 브라우저 확인은 Home에서 **800px 폭**과 **375px 폭**(10절). 아래는 추천안(a1·b1·c2·d1·e1·f1·g0) 기준이다. 결정이 다르면 "(결정)" 항목을 그 안에 맞춰 판정한다.

### 12.1 요구사항

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| Q1 | CTA가 모든 상태에서 보임 | 브라우저: 로딩(지연 5초)·0개·1개 이상·오류(요청 차단)·세션 로딩 중 5가지에서 CTA 존재 확인. grep `포트폴리오 만들기` in `titleComponent.tsx` | 5가지 모두 보임(오류는 `*serverFn*` 요청 차단 또는 오프라인으로 재현). `titleComponent.tsx`에 1건 |
| Q2 | CTA 마크업 | grep `asChild`, `<Link`, `to="/backtesting"` in `titleComponent.tsx`. 접근성 트리: 링크 이름 | 모두 1건. 접근성 트리에 role=link, 이름 `포트폴리오 만들기`, `href`가 `/backtesting`. `size=`·`variant=` 속성 없음(default `h-12`). `navigate`·`onClick` 0건 |
| Q3 | CTA 모양·상태 색 | Computed 스타일: 높이·반경·글자색·밑줄. 키보드 포커스 시 `box-shadow` | 높이 48px, 반경 pill, 글자 `rgb(255, 255, 255)`, `text-decoration-line: none`, 포커스 시 box-shadow에 `rgb(73, 79, 223)`(불투명) 포함 |
| Q4 | CTA 800px 배치 | 10절 800px 열 | 제목 줄 오른쪽, 같은 줄, 수직 중심 정렬 |
| Q5 | CTA 375px 배치 | 10절 375px 열 | 제목 줄 아래, 폭 = 영역 폭, 높이 48px |
| Q6 | 빈 상태 카드 축소·CTA 중복 제거 | grep `Button` in `portfolioList.tsx`: 오류 카드의 `다시 시도` 1곳만. 브라우저 0개 상태 카드 안의 `button`·`a` 개수. 높이 | `size="lg"` 0건, 빈 상태 분기에 `Button` 0건, 카드 안 `button`·`a` 0개, 높이 106~146px(800·375 모두) |
| Q7 | 빈 상태 문구 | 브라우저 문구 대조(7절) | `h2` `내 포트폴리오` + `p` `아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접 만들어 보세요.` 정확히 일치. `p`는 `text-sm text-muted-foreground`(14px, `rgb(80, 90, 99)`) |
| Q8 | 로딩 블록 구조 | grep `CustomSpinner`, `p-12`, `p-10`, `animate-spin` in `portfolioList.tsx` → 0건. `role="status"`, `animate-pulse`, `motion-reduce:animate-none`, `sr-only` 각 1건 이상. 접근성 트리 | 0건 / 있음. `status`의 이름(텍스트)이 `내 포트폴리오를 불러오는 중입니다`. 로딩 카드 안에 `h2 내 포트폴리오`가 있음 |
| Q9 | 로딩 높이(CLS-1) | 8절 방법 1·2. 800·375 | 126px ±2, 두 폭에서 같다 |
| Q10 | 로딩→0개 전환 이동(CLS-2·3) | 8절. 두 폭 | 카드 높이 차 ≤ 24px, `추천 포트폴리오` 카드 윗변 이동 ≤ 24px |
| Q11 | 로딩→목록 이동(CLS-4) | 8절(포트폴리오가 있는 계정). 값 기록 | **기록만**(값을 보고서에 적었는지 확인). 합격·불합격 판정 없음 |
| Q12 | 오류 카드 형식 통일 (결정 f) | grep `text-destructive`, `error.message`, `border-destructive/20`, `role="alert"`, `refetch`, `다시 시도` in `portfolioList.tsx`. 브라우저: 요청 차단 상태 | `text-destructive` 0건, `error.message` 0건, `border-destructive/20` 1건, `role="alert"` 1건, `refetch`·`다시 시도` 각 1건 이상. 제목 `rgb(25, 28, 31)`, 문구 `내 포트폴리오를 불러올 수 없습니다`/`잠시 후 다시 시도해 주세요.`. 접근성 트리: `h2` 아래 `h3`. 오류 원문 문자열이 화면 텍스트에 없음 |
| Q13 | 재시도 동작 | 브라우저: 오류 상태에서 요청 차단을 풀고 `다시 시도` 클릭 | 클릭 후 로딩 카드(126px)가 보이거나 결과로 바뀐다. **아무 반응이 없으면 실패**(그 경우 멈추고 보고, 훅 수정 금지) |
| Q14 | 게스트 안내 문구 (결정 c) | grep `24시간` in `titleComponent.tsx`·`portfolioList.tsx`. 브라우저 문구 | c2: 0건. 화면 문구가 `게스트 계정입니다.` + `로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다.` 정확히 일치. (c1·c3 선택 시: 문구가 7절 대안과 일치하고, c3이면 삭제가 실제로 동작함을 구현자가 증명) |
| Q15 | 안내 상자 모양·접근성 | grep `role="note"`, `bg-muted`, `Info`, `aria-hidden="true"`. 접근성 트리 | `role="note"` 1건, `Info`에 `aria-hidden="true"`, `role="alert"`·`aria-live` 0건 in `titleComponent.tsx`. 접근성 트리에 note 영역이 있고 아이콘은 없음. 안내 `p`가 `text-sm` 14px |
| Q16 | 안내 대비·크기 | Computed 스타일 | 글자 `rgb(25, 28, 31)` on `rgb(244, 244, 244)`(15.5:1, 계산값). 크기는 10절 |
| Q17 | 비게스트 화면 | 개발 서버 Google 로그인 계정으로 확인(자격 증명이 없으면 `isGuest` 분기 코드 확인으로 대체하고 보고서에 "브라우저 미확인" 표시) | h1 `{이름}님, 안녕하세요`, 배지·안내 없음, CTA 보임 |
| Q18 | 게스트 판정·세션 불변 (g0) | `git diff -- src/components/home/titleComponent.tsx`에서 `useSession`·`name`·`isGuest` 선언 3줄(5~7행)이 변경되지 않음 | 해당 줄이 diff에 없음. `isPending` 추가 없음. `authClient` import 불변 |
| Q19 | h1 줄 구성 | grep `min-w-0`, `flex-wrap`, `break-words` in `titleComponent.tsx`. 10절 | 각 1건 이상. 10절 h1 줄 행 통과 |
| Q20 | 카드 제목 구조 | 접근성 트리 제목 목록(로딩·오류·0개·목록) | 모든 상태에서 `h1` → `h2 내 포트폴리오`가 하나씩. 오류에서만 `h2` 아래 `h3`. `h2`가 없는 상태 0 |
| Q21 | 반경·테두리 일관 | grep `rounded-xl` in `portfolioList.tsx`: 바깥 카드 4개 모두. 로딩 막대·오류 상자만 `rounded-lg` | 바깥 `rounded-xl` 4건, `rounded-lg` 2건. 4상태 바깥 `border border-border bg-card p-6` 같다(5.4절) |
| Q22 | 목록 분기 불변 (결정 d) | `git diff -- src/components/home/portfolioList.tsx`의 hunk가 로딩·오류·빈 상태·import·훅 호출부에만 있음 | 목록 분기 JSX(현재 `ol`·`li`·`CustomTooltip`·`formatUsd` 줄)가 diff에 없음 |
| Q23 | 새 토큰·하드코딩 없음 | grep `style=\{\{`, `(bg\|text\|border\|ring\|divide)-(white\|black\|gray\|slate\|zinc\|neutral\|stone)`, `#[0-9a-fA-F]{3,6}` in 변경 파일 | 0건. 사용한 색 클래스가 모두 토큰(`bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`, `border-destructive/20`, `ring-ring`, `bg-primary`는 Button 내부) |
| Q24 | 키보드 | 키보드만으로: 페이지 로드 후 `main` 안 첫 Tab 정지점 확인 → Enter | 첫 정지점이 CTA. Enter로 `/backtesting` 이동. 포커스 링이 잘리지 않음(스크린샷). 안내 상자·배지·칩이 정지점 아님 |
| Q25 | 800px | 10절 800px 열 전체 | 전 항목 통과 |
| Q26 | 375px (카드 단위) | 10절 375px 열 전체 | 전 항목 통과 |
| Q27 | 확인 사항 8 (결정 e) | 14절 절차 1~5. 결과를 보고서에 기록 | 14절 기록 항목이 모두 채워져 있고, PortfolioList 구간에서 4×4 스피너·빈 카드가 재현되지 않음. `TrendList` 구간은 판정 제외(M-2) |
| Q28 | 로그인 화면 문구 (결정 c 확장) | 사용자가 포함을 결정한 경우만 grep `24시간` in `login.tsx` | 포함 결정 시 0건·문구가 7절 일치. 결정 없으면 `login.tsx` diff 0 |

### 12.2 회귀·공통

| ID | (a) 완료 기준 | (b) 확인 방법 | (c) 통과 조건 |
|---|---|---|---|
| G1 | `ui/*` 미변경 | `git diff -- src/components/ui/` | 비어 있음 |
| G2 | 세션·auth·서버 미변경 | `git diff -- src/lib/auth.ts src/lib/auth-client.ts src/lib/server src/lib/hooks` | 비어 있음 |
| G3 | 다른 Home 카드 미변경 | `git diff -- src/components/home/portfolioPresets.tsx src/components/home/portfolioPresetsModel.ts src/components/home/portfolioPresetsModel.test.ts src/components/home/trendList.tsx src/components/home/benchmarkCharts.tsx src/components/home/benchmarkChartModel.ts src/components/home/benchmarkChartModel.test.ts src/components/home/benchmarkReturnTable.tsx` | 비어 있음 |
| G4 | `index.tsx` 벤치마크 부분 불변 | `git diff -- src/routes/_authenticated/index.tsx` | a1: 비어 있음. a1': 벤치마크 `div`(`rounded-xl`, `h2 ... mb-1`, `<BenchmarkCharts />`) 줄이 diff에 없음 |
| G5 | 스피너·공용 컴포넌트 미변경 | `git diff -- src/components/spinner src/lib/utils.ts src/styles.css` | 비어 있음. `trendList.tsx`의 `CustomSpinner`는 그대로 |
| G6 | `login.tsx` 미변경(결정 없는 경우) | `git diff -- src/routes/login.tsx` | Q28 결정에 따라 비어 있음 또는 문구 한 줄 |
| G7 | 디자인 규칙 | `node scripts/design-check.mjs --all` | 종료 코드 0 |
| G8 | 타입·린트·테스트 | `pnpm check` (tsc → eslint → design-check → vitest) | 종료 코드 0. 미사용 import(`useNavigate`, `CustomSpinner`) 없음 |
| G9 | 변경 파일 목록 | `git status` + `git diff --stat` | 수정 `titleComponent.tsx`, `portfolioList.tsx` 2개. 그 외 없음(`docs/design-review/h-4/*` 제외. a1'·Q28 결정 시 `index.tsx`·`login.tsx` 추가 허용) |
| G10 | 데이터 호출 불변 | `portfolioList.tsx`에서 `useGetPortfolios({ options: {} })`, `useGetEtfInfos({})` 호출이 그대로. Network 탭 요청 수 | 호출 인자 불변. `getPortfolios`·ETF 요청 수가 변경 전과 같다 |
| G11 | `console.*` 미추가 | grep `console\.` in 변경 파일 | 신규 0건 |
| G12 | 추천 포트폴리오·시장·벤치마크 화면 동작 | 브라우저에서 추천 행 클릭 이동, 벤치마크 차트 로드 | 변경 전과 같다(이동·표시 이상 없음) |

## 13. M-3을 묶을 경우의 추가 범위와 위험 (결정 (d) d2 선택 시에만, 이 명세 본문은 H-4만 기준)

묶으면 `portfolioList.tsx` 목록 분기(현재 45~112행)에 아래가 더해진다.

| # | 변경 | 추가 위험·확인 |
|---|---|---|
| 1 | 평가액에 라벨 "최종 평가액" | `metrics.finalAmount`가 최종 평가액인지 확인 필요(추정, `PortfolioMetricsDTO` 정의) |
| 2 | 수익률 `formatSignedPercent` 표시 | `initialAmount`·`metrics.finalAmount`로 계산 가능(`PortfolioDTO` 확인)하나 `cumulativeReturnsPercent`가 목록 DTO에 있는지, `initialAmount` 0 처리가 필요하다(home.md 확인 사항 11). 계산식이 새 순수 함수가 되면 단위 테스트가 필요 |
| 3 | 이름 링크 `font-medium text-foreground hover:underline`, 행 전체 링크(M-1 패턴) | 클릭 영역이 바뀌어 `elementFromPoint` 검증(H-5 10절)이 추가된다 |
| 4 | 티커 `[ VTI ]` → 비중 칩, 툴팁·`useGetEtfInfos` 제거 | 포트폴리오 자산 비중이 `portfolio.assets[].weight`로 있다(코드 확인 `portfolio.ts` 26행 부근). `formatWeightPercent`는 `portfolioPresetsModel.ts`에서 import만(diff 0). 툴팁 제거는 ETF 이름이 Home에서 완전히 사라지는 결정(H-5 결정 c1과 같음) |
| 5 | `{n}개의 자산`에 색 지정 | 스타일만 |
| 6 | `rounded-xl` → `rounded-lg` | **PortfolioList만 바꾸면 이웃 카드와 반경이 달라진다.** 통일하려면 H-3(`index.tsx`)·H-5(`portfolioPresets.tsx`)가 확정한 줄을 건드려야 하므로 묶음에서도 제외 권장(확인 사항 12 먼저) |

위험: (1) 목록 행 높이가 바뀌어 CLS-4 기준이 달라진다 (2) 정보가 늘어 375px 줄바꿈 검증 범위가 커진다 (3) 한 번의 diff가 커져 리뷰어가 "목록 분기 불변(Q22)"을 쓸 수 없고 판정 항목이 20개 이상 더 늘어난다 (4) 데이터 확인(수익률)이 필요하면 구현이 멈춘다. 분리(d1)를 추천한다.

## 14. 확인 사항 8(첫 화면 빈 카드·백틱) 재현 절차와 판정 기준 (결정 (e) e1 선택 시)

**가설(미확인)**: "빈 카드"는 로딩 박스의 4×4px 스피너(`border-2`, 크기 클래스 없음), "백틱 단일 문자"는 같은 스피너가 H-5 이전 추천 포트폴리오 티커 자리에 놓였을 때의 모습이다. `font-display: swap`이라 폰트 때문이 아니다(home.md).

재현 절차 (구현 전 코드로 한 번, 구현 후 한 번):

1. `pnpm dev`로 서버 실행. Chrome에서 게스트로 로그인한 뒤 `/`로 이동. 쿠키는 지우지 않는다.
2. DevTools → Network: "Disable cache" 켜기, Throttling을 Custom(지연 5000ms) 또는 Slow 4G.
3. 창 폭 800(높이 600). Performance 패널에서 새로고침 기록(스크린샷 켜기), 또는 새로고침 직후 3~5초 안에 콘솔에서 실행:
   ```js
   [...document.querySelectorAll('.animate-spin')].map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height] })
   [...document.querySelectorAll('div.rounded-xl, div.rounded-lg')].filter(d => d.offsetHeight >= 60 && d.innerText.trim() === '').map(d => d.className)
   ```
4. 같은 절차를 375 폭에서 한 번 더.
5. 기록: 로딩 프레임마다 ① 텍스트 없는 카드 유무 ② 단일 문자(백틱) 표시 유무 ③ 스피너 크기.

판정 기준:

| 시점 | 기대(가설이 맞다면) | H-4 통과 조건 |
|---|---|---|
| 구현 전(현재 코드) | `.animate-spin`이 4×4(`PortfolioList`)와 `TrendList`용으로 나타난다. 텍스트 없는 `rounded-lg` 박스 약 102px가 보인다 | (재현 확인 기록) |
| 구현 후 | `PortfolioList` 구간에는 `.animate-spin`이 없고, `내 포트폴리오` 카드가 `h2` 텍스트와 `role="status"` 막대를 가진다 | 3번의 두 번째 식 결과에 `내 포트폴리오` 카드가 나오지 않는다. 나오는 항목은 `TrendList` 스피너 박스(M-2 이관)뿐이다 |

가설과 다르게 H-4 이후에도 PortfolioList 구간에서 빈 카드·백틱이 재현되면 **멈추고 보고**한다(원인이 `isLoading`/세션 하이드레이션 쪽일 수 있으며 범위 밖 파일 조사가 필요하다).

## 15. 확인 필요 사항 (추정·가설, 결정 제외)

1. (가설) `Button asChild` + `Link`가 `<a>`로 렌더되고 글자색 흰색·밑줄 없음·`rounded-full`이 적용된다. 전역 `a`는 `@layer base`라 유틸리티가 이긴다고 판단했다(코드 확인 + 레이어 규칙). 구현 후 Q3으로 확인.
2. (가설) `cn`이 `twMerge`라 `focus-visible:ring-ring`이 `ring-ring/50`을 덮는다. Q3의 box-shadow 확인.
3. (가설) `break-words`가 현재 Tailwind v4에서 `overflow-wrap: break-word`로 동작한다.
4. (추정) 안내 문구 줄 수(800에서 1~2줄, 375에서 3줄)와 사이드바 폭(H-1)에 따른 카드 폭. 10절은 줄 수가 아니라 높이 범위로 판정한다.
5. (추정) 프로덕션에서 비게스트 계정이 없다. 근거: 게스트 생성 외 가입 UI 없음, Google 소셜 `enabled: NODE_ENV !== 'production'`, 로그인 화면 Google 버튼은 `development` 한정(코드 확인). 운영 DB에 직접 만든 계정이 있는지는 코드로 알 수 없다.
6. (가설) 재시도 시 `pending`으로 돌아가 로딩 카드가 보인다(Q13). 오류 상태에서 이전 데이터가 있는 경우(백그라운드 재조회 실패)는 오류 카드가 목록을 가린다 — 현행과 같은 동작이며 이번에 바꾸지 않는다(추정).
7. (추정) 게스트가 쓰는 세션 만료가 7일이라 로그아웃·쿠키 삭제 외에도 시간이 지나면 접근이 끊길 수 있다(`auth.ts` `expiresIn`, 갱신 주기는 라이브러리 기본값 가설). c2 문구는 이를 담지 않지만 거짓은 아니다.
8. (가설) `Info` 아이콘과 `role="note"`가 스크린리더에서 잡음 없이 읽힌다. 아이콘은 `aria-hidden`.
9. 계산한 높이(126·106~146·128·200 등)는 줄 높이·글자 폭 가정에 따른다. 실측과 ±10px 이상 다르면 10절 허용 범위를 조정해 달라고 매니저에게 보고한다.
10. 사용자 결정이 필요한 것: (a)~(h), 특히 **(c) 24시간 문구**(Home·로그인 화면 모두), (e) 확인 사항 8, (g) g2(판정 출처 변경)를 별도 작업으로 할지.

## 16. `home.md` 갱신 시 바꿀 문장 (이번에는 수정하지 않음, 구현·승인 뒤 매니저가 반영)

| 위치 | 현재 문장 | 바꿀 문장 |
|---|---|---|
| H-4 개선안 1번째 줄 | `주요 CTA를 상태와 무관하게 항상 제목 줄 오른쪽에 Button size="default"(h-12, rounded-full) "포트폴리오 만들기"로 배치(모바일은 제목 아래 w-full)... 구조는 Home에서 TitleComponent 옆에 두는 형태 제안.` | `CTA는 TitleComponent 안 제목 줄에 둔다(데스크톱 md+ 오른쪽 justify-between, 모바일 제목 줄 아래 w-full). Button asChild + Link to="/backtesting", default h-12, no-underline, focus-visible:ring-ring. 빈 상태 카드에는 버튼이 없다.` |
| H-4 개선안 2번째 줄 | `빈 상태 문구 제안: 제목 "아직 만든 포트폴리오가 없어요", 본문 ...` | `빈 상태는 h2 "내 포트폴리오"(4상태 공통) + 한 문단 "아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접 만들어 보세요."(약 106~146px).` |
| H-4 개선안 3번째 줄 | `게스트 안내를 Alert 형태 ... 문구: "게스트 계정입니다. 저장한 포트폴리오는 24시간 뒤 자동 삭제됩니다."` | `게스트 안내는 bg-muted rounded-lg px-4 py-3 text-sm text-foreground 상자 + Info 아이콘(role="note")이다. 문구는 사실에 맞춰 "게스트 계정입니다. 로그아웃하거나 브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다."로 한다. 24시간 자동 삭제는 구현돼 있지 않다(research.md 47행).` |
| H-4 개선안 4번째 줄(로딩) | `로딩 블록 높이를 빈 상태 카드와 비슷하게(min-h-[160px]) 맞춰 CLS를 줄인다.` | `로딩은 같은 카드 틀(h2 + h-10 막대, role="status")로 126px 고정. 빈 상태 결과와의 높이 차 ≤ 24px. 스피너 박스는 쓰지 않는다(CustomSpinner 크기 없음 → 4×4px).` |
| H-4 문제 3 | `관찰 2의 "카드가 비고 백틱만 보임"은 ... (추정)` | `원인 후보: 4×4px 스피너 박스(PortfolioList)와 H-5 이전 티커 자리 스피너(가설). H-4 이후 PortfolioList에는 스피너가 없고 TrendList에 남는다(M-2). 재현 절차는 docs/design-review/h-4/02-designer.md 14절.` |
| H-4 문제 4 | `...데이터가 삭제된다는 중요한 정보다.` | `게스트 안내 문구는 사실이 아니었다(삭제 함수 호출처 0). 실제로는 로그아웃·쿠키 삭제 후 같은 계정으로 다시 들어갈 수 없다.` |
| M-3 문제 | `오류 상태에서만 text-destructive 박스를 쓰는 등 ...` | `(H-4 반영) 오류 카드는 H-3 형식으로 통일됨. 남은 문제: 라벨·수익률·링크·rounded-xl.` |
| 4절 확인 사항 8 | `관찰 2의 첫 화면 빈 카드·백틱의 원인 (브라우저에서 재현 필요)...` | `(H-4 확인 중) 후보: 4×4px 스피너. H-4 후 PortfolioList 구간 확인, TrendList 구간은 M-2.` |
| 3절 D행 내용 | `CTA 항상 노출, 게스트 안내 강조, 빈 상태 문구, 금액 표기·라벨·카드 모서리 통일` | `(H-4) CTA 항상 노출, 게스트 안내 상자·사실 문구, 빈 상태 축소, 로딩 126px, 오류 카드 H-3 형식. (M-3 남음) 라벨·수익률·링크·카드 반경` |
| `research.md` 「스타일 시스템」 | (없음) | 사실에 맞춰 게스트 안내 상자 형식을 추가할지는 매니저 판단. 47행의 "24시간 만료는 강제되지 않는다"는 그대로 정본 |

## 17. 추가 제안 (범위 밖, 짧게)

- `login.tsx` 75행의 "24시간 후 자동으로 삭제됩니다"도 같은 이유로 거짓이다. 3절 (c)에서 사용자가 같은 작업에 넣을지 결정해야 한다.
- 게스트 만료·삭제를 실제로 구현할지(또는 `guestExpiresAt`·`clearGuestAccount` 코드 정리)는 제품 결정이다.
- `/portfolio` 빈 상태 버튼 "포트폴리오 생성하기"와 Home "포트폴리오 만들기" 라벨 통일.
- `CustomSpinner` 기본 크기(`size-6`, L-1)는 `TrendList`·`portfolioMetrics`에서도 4×4px 점 문제를 만든다.
- g2(서버가 이미 받은 `session.user.isGuest` 사용)는 깜빡임·이름 오판정을 모두 없애므로 별도 작업으로 권장한다.
