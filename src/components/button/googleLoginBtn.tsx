// components/auth/GoogleSignInButton.tsx
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { authClient } from '#/lib/auth-client'
import { Button } from '../ui/button'
import { showToast } from '../toast/customToast'

interface GoogleSignInButtonProps {
  variant?: 'default' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  callbackUrl?: string
  className?: string
}

export default function GoogleSignInButton({
  variant = 'default',
  size = 'md',
  disabled = false,
  callbackUrl = '/',
  className = '',
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleSignIn = async () => {
    try {
      setIsLoading(true)
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: callbackUrl,
      })

      // 서버 오류는 값으로 오므로 예외로 바꿔 catch 한 곳에서 처리한다. 성공하면 Google로 이동한다
      if (error) throw error
    } catch (error) {
      console.error(error)

      setIsLoading(false)
      showToast.error('Google 로그인에 실패했습니다. 다시 시도해 주세요.')
    }
  }

  // Size variants
  const sizeClasses = {
    sm: 'h-10 px-4 text-sm',
    md: 'h-12 px-6 text-base',
    lg: 'h-14 px-8 text-lg',
  }

  // Style variants
  const variantClasses = {
    default: `
      bg-foreground text-background
      hover:bg-foreground/90
      focus:ring-2 focus:ring-ring focus:ring-offset-2
    `,
    outline: `
      bg-transparent border-2 border-border text-foreground
      hover:bg-muted
      focus:ring-2 focus:ring-ring focus:ring-offset-2
    `,
  }

  return (
    <Button
      onClick={handleSignIn}
      disabled={disabled || isLoading}
      className={`
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        flex items-center justify-center gap-3
        min-w-[200px] font-medium
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      aria-label="Google로 로그인"
      type="button"
    >
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <>
          {/* Google 로고 SVG (공식) */}
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>

          <span>Google로 로그인</span>
        </>
      )}
    </Button>
  )
}
