import Gnb from '#/components/gnb'
import { getSessionFn } from '#/lib/server/sessionFn'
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
    <div className="flex h-screen">
      <Gnb />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
