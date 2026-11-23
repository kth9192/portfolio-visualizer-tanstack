import { useRouteContext } from '@tanstack/react-router'
import { Info } from 'lucide-react'
import { titleDisplay } from './home/titleModel'

// 게스트 계정 자동 삭제 안내. Home 제목 아래와 포트폴리오 목록에 같은 문구로 둔다.
// 세션은 _authenticated의 beforeLoad가 서버·클라이언트에 같은 값으로 넣어 둔다. 클라이언트 세션 훅은
// 서버 HTML(세션 없음)과 첫 렌더가 달라질 수 있어 쓰지 않는다(docs/research.md 「인증」)
function GuestNotice() {
  const { session } = useRouteContext({ from: '/_authenticated' })
  const { isGuest } = titleDisplay(session.user)
  if (!isGuest) return null

  // 삭제는 앱 밖 pg_cron 작업이 매일 03:00 KST에 한다(docs/research.md 「인증」)
  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground"
    >
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-medium">게스트 계정입니다.</span> 생성한 뒤 하루가
        지나면 그다음 새벽 3시에 저장한 포트폴리오와 함께 자동 삭제됩니다.
        로그아웃하거나 브라우저 데이터를 지워도 다시 볼 수 없습니다.
      </p>
    </div>
  )
}

export default GuestNotice
