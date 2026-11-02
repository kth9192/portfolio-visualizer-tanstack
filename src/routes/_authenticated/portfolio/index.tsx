import { Link, createFileRoute } from '@tanstack/react-router'
import { getQueryClient } from '#/lib/queryProvider'
import { queryKeys } from '#/lib/hooks/query/keys'
import { fetchPortfolios } from '#/lib/hooks/query/usePortfolios'
import PageContainer from '#/components/container/pageContainer'
import PortfolioList from '#/components/portfolio/portfolioList'
import GuestNotice from '#/components/guestNotice'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_authenticated/portfolio/')({
  head: () => ({ meta: [{ title: '내 포트폴리오 | Portfolio Visualizer' }] }),
  // 실패해도 라우트 오류 화면 대신 목록의 오류 상태로 보여 준다
  loader: async () => {
    try {
      await getQueryClient().ensureQueryData({
        queryKey: queryKeys.portfolios.list(),
        queryFn: fetchPortfolios,
      })
    } catch {
      // 컴포넌트가 다시 조회하고 오류 상태를 그린다
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-medium tracking-tight">내 포트폴리오</h1>
            <p className="text-sm text-muted-foreground mt-1">저장된 포트폴리오를 관리하세요</p>
          </div>
          <Button asChild className="w-full md:w-auto md:shrink-0">
            <Link to="/backtesting">포트폴리오 만들기</Link>
          </Button>
        </div>
        <GuestNotice />
      </div>
      <PortfolioList />
    </PageContainer>
  )
}
