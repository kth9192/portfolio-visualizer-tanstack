import { twMerge } from 'tailwind-merge'

interface CustomSpinnerProps {
  className?: string
}

function CustomSpinner({ className }: CustomSpinnerProps) {
  return (
    // 기본 크기를 앞에 두어 호출부의 size-*가 이기게 한다
    <div
      role="status"
      className={twMerge(
        'animate-spin rounded-full border-2 border-muted border-t-foreground size-6',
        className,
      )}
    >
      <span className="sr-only">불러오는 중입니다</span>
    </div>
  )
}

export default CustomSpinner
