import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

// 시장 분석 영역별 로딩·오류 상태. 모양은 Home 차트의 로딩·오류 블록과 맞춘다

interface SectionLoadingProps {
  label: string
  className?: string
}

export function SectionLoading({ label, className }: SectionLoadingProps) {
  return (
    <div
      role="status"
      className={cn(
        'rounded-xl bg-muted animate-pulse motion-reduce:animate-none',
        className,
      )}
    >
      <span className="sr-only">{label}</span>
    </div>
  )
}

interface SectionErrorProps {
  title: string
  onRetry: () => void
  className?: string
}

export function SectionError({ title, onRetry, className }: SectionErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-xl border border-destructive/20 bg-card p-6 text-center',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}
