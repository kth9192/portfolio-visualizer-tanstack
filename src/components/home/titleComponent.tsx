import { authClient } from '#/lib/auth-client'
import { Link } from '@tanstack/react-router'
import { Info } from 'lucide-react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'

function TitleComponent() {
  const { data: session } = authClient.useSession()
  const name = session?.user.name ?? ''
  const isGuest = !name || name.includes('guest')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 break-words text-3xl font-medium text-foreground tracking-tight">
            {isGuest ? '안녕하세요' : `${name}님, 안녕하세요`}
          </h1>
          {isGuest && (
            <Badge variant="secondary" className="text-xs">
              게스트
            </Badge>
          )}
        </div>
        {/* 포트폴리오 유무와 상관없이 만들기 진입점을 항상 둔다 */}
        <Button
          asChild
          className="w-full no-underline focus-visible:ring-ring md:w-auto md:shrink-0"
        >
          <Link to="/backtesting">포트폴리오 만들기</Link>
        </Button>
      </div>

      {/* 게스트 데이터를 자동으로 지우는 코드는 호출되지 않는다(clearGuestAccount 호출처 없음).
          그래서 실제로 일어나는 일만 안내한다(docs/plan.md 「게스트 판정·만료 정리」) */}
      {isGuest && (
        <div
          role="note"
          className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground"
        >
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium">게스트 계정입니다.</span> 로그아웃하거나
            브라우저 데이터를 지우면 저장한 포트폴리오를 다시 볼 수 없습니다.
          </p>
        </div>
      )}
    </div>
  )
}

export default TitleComponent
