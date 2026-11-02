import { Link, useRouteContext } from '@tanstack/react-router'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import GuestNotice from '../guestNotice'
import { titleDisplay } from './titleModel'

function TitleComponent() {
  // 세션은 _authenticated의 beforeLoad가 서버·클라이언트에 같은 값으로 넣어 둔다. 클라이언트 세션 훅은
  // 서버 HTML(세션 없음)과 첫 렌더가 달라질 수 있어 쓰지 않는다(docs/research.md 「인증」)
  const { session } = useRouteContext({ from: '/_authenticated' })
  const { isGuest, greeting } = titleDisplay(session.user)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 break-words text-3xl font-medium text-foreground tracking-tight">
            {greeting}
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

      <GuestNotice />
    </div>
  )
}

export default TitleComponent
