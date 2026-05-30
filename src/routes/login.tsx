import { createFileRoute, useNavigate } from '@tanstack/react-router'
import GoogleSignInButton from '#/components/button/googleLoginBtn'
import CustomSpinner from '#/components/spinner/customSpinner'
import { showToast } from '#/components/toast/customToast'
import { Button } from '#/components/ui/button'
import { usePostGuestLogin } from '#/lib/hooks/query/usePostGuestLogin'

export const Route = createFileRoute('/login')({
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
    <section className="flex justify-center items-center h-screen bg-gray-50">
      <div className="flex flex-col w-full max-w-sm mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-light text-gray-900 mb-3">Welcome!</h1>
          <div className="w-12 h-0.5 bg-blue-600 mx-auto"></div>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <GoogleSignInButton size="sm" />
        )}

        <div className="flex justify-center items-center gap-2 mt-8">
          {isPending ? (
            <CustomSpinner className="size-10" />
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="w-full h-10 underline py-5 shadow bg-white hover:text-white hover:bg-black transition-colors"
              onClick={handleGuestLogin}
            >
              가입없이 로그인하기
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
