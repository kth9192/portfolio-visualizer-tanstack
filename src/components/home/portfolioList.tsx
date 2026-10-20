import useGetEtfInfos from '#/lib/hooks/query/useGetEtfInfos'
import useGetPortfolios from '#/lib/hooks/query/useGetPortfolios'
import { formatUsd } from '#/lib/utils'
import { Link } from '@tanstack/react-router'
import CustomTooltip from '../tooltip/customTooltip'
import { Button } from '../ui/button'

function PortfolioList() {
  const {
    data: portfolios,
    isLoading,
    error,
    refetch,
  } = useGetPortfolios({
    options: {},
  })

  const {
    data: etfInfos,
    // isLoading: etfInfosLoading,
    // error: etfInfosError,
  } = useGetEtfInfos({})

  const title = (
    <h2 className="text-xl font-medium text-foreground tracking-tight">
      내 포트폴리오
    </h2>
  )

  // 로딩 막대(h-10)를 빈 상태 문구 2줄 높이에 맞춰, 결과가 와도 카드 높이가 거의 같게 한다
  // (2026-10-20 측정: 로딩·빈 상태 모두 125px)
  return isLoading ? (
    <div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
      {title}
      <div
        role="status"
        className="h-10 w-full max-w-md rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
      >
        <span className="sr-only">내 포트폴리오를 불러오는 중입니다</span>
      </div>
    </div>
  ) : error ? (
    <div className="flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-6">
      {title}
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-foreground">
            내 포트폴리오를 불러올 수 없습니다
          </h3>
          <p className="text-sm text-muted-foreground">
            잠시 후 다시 시도해 주세요.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    </div>
  ) : portfolios && portfolios.length > 0 ? (
    <div className="flex flex-col w-full gap-6 bg-card rounded-xl border border-border p-6">
      <h2 className="text-xl font-medium text-foreground tracking-tight">내 포트폴리오</h2>

      <ol className="flex flex-col gap-4">
        {portfolios.map((portfolio) => (
          <li
            key={portfolio.id}
            className="flex justify-between items-center gap-2 border-y first:border-t-0 last:border-b-0 border-border py-2"
          >
            <div className="flex flex-col">
              <Link
                to="/portfolio/$id"
                params={{ id: portfolio.id }}
                className="underline text-lg"
              >
                <span className="font-medium">{portfolio.name}</span>
              </Link>
              <span className="text-muted-foreground text-sm">
                {portfolio.description || '설명 없음'}
              </span>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="font-medium">
                {formatUsd(Number(portfolio.metrics.finalAmount))}
              </div>

              <span className="text-sm">
                {portfolio.assets.length}개의 자산
              </span>
              <ul className="flex gap-2 text-muted-foreground text-sm">
                {portfolio.assets.map((asset) => (
                  <li key={asset.id}>
                    <CustomTooltip
                      contentClass="p-2 rounded-md"
                      content={
                        <div className="flex flex-col gap-2">
                          <div>{asset.symbol}</div>
                          <div>
                            {
                              etfInfos?.find(
                                (item) => item.symbol === asset.symbol,
                              )?.longName
                            }
                          </div>
                          <div>
                            {etfInfos
                              ?.find((item) => item.symbol === asset.symbol)
                              ?.holdings?.map((holding) => holding.name)}
                          </div>
                          <div>
                            {etfInfos
                              ?.find((item) => item.symbol === asset.symbol)
                              ?.sectors?.map((sector) => sector.sectorName)}
                          </div>
                        </div>
                      }
                    >
                      [ {asset.symbol} ]
                    </CustomTooltip>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  ) : (
    // 만들기 버튼은 제목 줄(TitleComponent)에 항상 있으므로 여기서는 반복하지 않는다
    <div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
      {title}
      <p className="text-sm text-muted-foreground">
        아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접
        만들어 보세요.
      </p>
    </div>
  )
}

export default PortfolioList
