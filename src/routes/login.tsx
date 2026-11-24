import GoogleSignInButton from '#/components/button/googleLoginBtn'
import CustomSpinner from '#/components/spinner/customSpinner'
import { showToast } from '#/components/toast/customToast'
import { Button } from '#/components/ui/button'
import { useGuestLogin } from '#/lib/hooks/mutation/useGuestLogin'
import { getSessionFn } from '#/lib/server/functions/session'
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from '@tanstack/react-router'

export const Route = createFileRoute('/login')({
  head: () => ({ meta: [{ title: '로그인 | Portfolio Visualizer' }] }),
  // 이미 로그인했으면 홈으로 보낸다. 여기서 「가입 없이 시작하기」를 다시 누르면 새 게스트가 만들어져
  // 기존 게스트 데이터를 다시 열 수 없게 된다(docs/design/login.md LG-1)
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (session) throw redirect({ to: '/' })
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()

  const { mutate, isPending } = useGuestLogin({
    onCreateSuccess: () => {
      showToast.success('로그인 성공')

      navigate({ to: '/' })
    },
    onCreateError: () =>
      showToast.error('게스트 계정을 만들지 못했습니다. 다시 시도해 주세요.'),
  })

  return (
    <section className="dark flex justify-center items-center min-h-dvh bg-background">
      <div className="flex flex-col w-full max-w-sm mx-auto px-6">
        {/* 브랜드 */}
        <div className="mb-16">
          {/* 파비콘(public/favicon.svg)과 같은 마크. 이 화면은 다크 고정이라 primary가 흰색이므로
              바탕은 브랜드색이 유지되는 chart-1, 선은 흰색인 foreground를 쓴다 */}
          <svg aria-hidden="true" viewBox="0 0 32 32" className="w-8 h-8 mb-8">
            <rect width="32" height="32" rx="7" className="fill-chart-1" />
            <polyline
              points="6.5,22 12.5,15.5 17.5,19 25,10"
              fill="none"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-foreground"
            />
            <circle cx="25" cy="10" r="2.2" className="fill-foreground" />
          </svg>
          <h1 className="text-4xl font-medium text-foreground tracking-tight leading-tight mb-3">
            Portfolio
            <br />
            Visualizer
          </h1>
          <p className="text-sm text-muted-foreground">
            ETF 백테스팅 및 AI 포트폴리오 분석 플랫폼
          </p>
        </div>

        {/* 버튼 영역 */}
        <div className="flex flex-col gap-3">
          {isPending ? (
            // 버튼과 같은 높이로 두어 대기 중에 아래가 밀리지 않게 한다
            <div className="flex h-14 items-center justify-center">
              <CustomSpinner className="size-8" />
            </div>
          ) : (
            <Button
              type="button"
              variant="default"
              size="lg"
              // 기본 반투명 링은 검정 배경에서 보이지 않아 불투명 링을 쓴다
              className="w-full focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => mutate()}
            >
              가입 없이 시작하기
            </Button>
          )}

          {process.env.NODE_ENV === 'development' && (
            <GoogleSignInButton size="sm" />
          )}
        </div>

        <p className="mt-8 text-xs text-muted-foreground text-left leading-relaxed break-keep">
          게스트 계정은 생성한 뒤 하루가 지나면 그다음 새벽 3시에 자동 삭제됩니다.
          로그아웃하거나 브라우저 데이터를 지우면 다시 열 수 없습니다.
        </p>
        <Link
          to="/privacy"
          className="mt-4 w-fit rounded-sm text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          개인정보 처리방침
        </Link>
      </div>
    </section>
  )
}
