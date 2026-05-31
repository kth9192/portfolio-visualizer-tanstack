import { authClient } from '#/lib/auth-client'
import { Badge } from '../ui/badge'

function TitleComponent() {
  const { data: session } = authClient.useSession()
  const name = session?.user?.name ?? ''
  const isGuest = !name || name.includes('guest')

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-medium text-foreground tracking-tight">
          {isGuest ? '안녕하세요' : `${name}님, 안녕하세요`}
        </h1>
        {isGuest && (
          <Badge variant="secondary" className="text-xs">
            게스트
          </Badge>
        )}
      </div>

      {isGuest && (
        <p className="text-sm text-muted-foreground">
          사용 정보는 24시간 이후 자동 삭제됩니다.
        </p>
      )}
    </div>
  )
}

export default TitleComponent
