import Gnb from '#/components/gnb'
import { getSessionFn } from '#/lib/server/functions/session'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated')({
  component: RouteComponent,
  beforeLoad: async () => {
    const session = await getSessionFn()

    if (!session) throw redirect({ to: '/login' })

    return { session }
  },
})

function RouteComponent() {
  return (
    <div className="flex flex-col md:flex-row h-dvh">
      <Gnb />
      {/* relative: Select가 숨겨 둔 absolute <select>가 main 밖(html)을 기준으로 놓여 페이지 스크롤이 하나 더 생기지 않게 한다 */}
      <main className="relative flex-1 min-w-0 min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
