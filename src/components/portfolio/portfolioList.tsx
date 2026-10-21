import { Button } from '#/components/ui/button'
import useGetPortfolios from '#/lib/hooks/query/useGetPortfolios'
import { CircleOff } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import PortfolioListItem from './portfolioListItem'

function PortfolioList() {
  const navigate = useNavigate()
  const { data: portfolios, isLoading, error, refetch } = useGetPortfolios({})

  if (isLoading) return null

  // 조회 실패를 빈 목록으로 보이지 않게 한다
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-xl border border-destructive/20 bg-card p-6 text-center"
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-foreground">
            포트폴리오를 불러올 수 없습니다
          </h3>
          <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  return (
    <>
      {!portfolios || portfolios.length === 0 ? (
        <div className="text-center py-16 bg-muted rounded-xl border-2 border-dashed border-border">
          <div className="mx-auto mb-4 bg-muted-foreground rounded-xl w-fit p-4">
            <CircleOff className="text-background" />
          </div>
          <h3 className="text-lg font-medium text-foreground mb-2">아직 포트폴리오가 없습니다</h3>
          <p className="text-muted-foreground mb-4">첫 번째 포트폴리오를 생성해보세요</p>
          <Button onClick={() => navigate({ to: '/backtesting' })}>포트폴리오 생성하기</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {portfolios.map((portfolio) => (
            <PortfolioListItem key={portfolio.id} portfolio={portfolio} />
          ))}
        </div>
      )}

      {portfolios && portfolios.length > 0 && (
        <div className="text-center text-sm text-muted-foreground pt-4 border-t border-border">
          총 {portfolios.length}개의 포트폴리오
        </div>
      )}
    </>
  )
}

export default PortfolioList
