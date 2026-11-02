import { Button } from '#/components/ui/button'
import usePortfolios from '#/lib/hooks/query/usePortfolios'
import PortfolioListItem from './portfolioListItem'

function PortfolioList() {
  const { data: portfolios, isLoading, error, refetch } = usePortfolios({})

  if (isLoading) {
    return (
      <div
        role="status"
        className="h-24 w-full rounded-xl bg-muted animate-pulse motion-reduce:animate-none"
      >
        <span className="sr-only">포트폴리오를 불러오는 중입니다</span>
      </div>
    )
  }

  // 조회 실패를 빈 목록으로 보이지 않게 한다
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-xl border border-destructive/20 bg-card p-6 text-center"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-foreground">
            포트폴리오를 불러올 수 없습니다
          </h2>
          <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  // 만들기 버튼은 화면 머리에 항상 있으므로 빈 상태에서 반복하지 않는다(Home과 같음)
  if (!portfolios || portfolios.length === 0) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-medium text-foreground">아직 저장한 포트폴리오가 없어요</h2>
        <p className="text-sm text-muted-foreground">
          백테스트를 실행하고 저장하면 여기에 모입니다.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {portfolios.map((portfolio) => (
          <PortfolioListItem key={portfolio.id} portfolio={portfolio} />
        ))}
      </ul>
      <p className="text-center text-sm text-muted-foreground">총 {portfolios.length}개</p>
    </>
  )
}

export default PortfolioList
