import { createFileRoute, useNavigate } from '@tanstack/react-router'
import GoogleSignInButton from '#/components/button/googleLoginBtn'
import CustomSpinner from '#/components/spinner/customSpinner'
import { showToast } from '#/components/toast/customToast'
import { Button } from '#/components/ui/button'
import { usePostGuestLogin } from '#/lib/hooks/query/usePostGuestLogin'

export const Route = createFileRoute('/login')({
  head: () => ({ meta: [{ title: '로그인 | Portfolio Visualizer' }] }),
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()

  const { mutateAsync, isPending } = usePostGuestLogin({
    onCreateSuccess: () => {
      setTimeout(() => {
        showToast.success('로그인 성공')
        navigate({ to: '/' })
      }, 1000)
    },
    onCreateError: (error) => {
      showToast.error('로그인 실패')
      console.log(error)
    },
  })

  const handleGuestLogin = async () => {
    try {
      await mutateAsync()
    } catch (error) {
      console.error(error)
      showToast.error('로그인 실패')
    }
  }

  return (
    <section className="dark flex justify-center items-center h-screen bg-background">
      <div className="flex flex-col w-full max-w-sm mx-auto px-6">
        {/* 브랜드 */}
        <div className="mb-16">
          <div className="w-8 h-8 rounded-lg bg-primary mb-8" />
          <h1 className="text-4xl font-medium text-foreground tracking-tight leading-tight mb-3">
            Portfolio<br />Visualizer
          </h1>
          <p className="text-sm text-muted-foreground">
            ETF 백테스팅 및 AI 포트폴리오 분석 플랫폼
          </p>
        </div>

        {/* 버튼 영역 */}
        <div className="flex flex-col gap-3">
          {isPending ? (
            <div className="flex justify-center py-4">
              <CustomSpinner className="size-8" />
            </div>
          ) : (
            <Button
              type="button"
              variant="default"
              size="lg"
              className="w-full"
              onClick={handleGuestLogin}
            >
              가입없이 시작하기
            </Button>
          )}

          {process.env.NODE_ENV === 'development' && (
            <GoogleSignInButton size="sm" />
          )}
        </div>

        <p className="mt-8 text-xs text-muted-foreground text-center leading-relaxed">
          게스트 계정은 로그아웃하거나 브라우저 데이터를 지우면 다시 열 수 없습니다.
        </p>
      </div>
    </section>
  )
}
