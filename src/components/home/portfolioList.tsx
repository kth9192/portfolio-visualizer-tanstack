import type { PortfolioDTO } from '#/interface/dto/portfolio'
import useGetEtfInfos from '#/lib/hooks/query/useGetEtfInfos'
import useGetPortfolios from '#/lib/hooks/query/useGetPortfolios'
import useGetTrends from '#/lib/hooks/query/useGetTrends'
import { formatWithCommas } from '#/lib/utils'
import { format } from 'date-fns'
import { Link, useNavigate } from '@tanstack/react-router'
import CustomSpinner from '../spinner/customSpinner'
import CustomTooltip from '../tooltip/customTooltip'
import { Button } from '../ui/button'

function PortfolioList() {
  const navigate = useNavigate()
  const {
    data: portfolios,
    isLoading,
    error,
  } = useGetPortfolios({
    options: {},
  })

  const {
    data: etfInfos,
    // isLoading: etfInfosLoading,
    // error: etfInfosError,
  } = useGetEtfInfos({})

  const {
    data: trends,
    // isLoading: trendsLoading,
    // error: trendsError,
  } = useGetTrends({})

  const getCurrentAmount = (portfolio: PortfolioDTO) => {
    return formatWithCommas(
      portfolio.assets
        .reduce((acc, asset) => {
          return (
            acc +
            asset.shares *
              (trends?.find((item) => item.symbol === asset.symbol)
                ?.adj_close ?? 0)
          )
        }, 0)
        .toFixed(2),
    )
  }

  const handleMoveToCreatePortfolio = () => {
    navigate({ to: '/backtesting' })
  }

  return isLoading ? (
    <div className="flex flex-col items-center justify-center w-full gap-4 bg-card rounded-lg border border-border p-12">
      <CustomSpinner />
    </div>
  ) : error ? (
    <div className="flex flex-col items-center justify-center w-full gap-4 bg-card rounded-lg border border-destructive/20 p-12">
      <div className="text-destructive text-center">
        <h3 className="text-lg font-semibold mb-2">
          데이터를 불러올 수 없습니다
        </h3>
        <p className="text-sm text-muted-foreground">
          {error.message ||
            '포트폴리오 데이터를 가져오는 중 오류가 발생했습니다.'}
        </p>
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
              {/* <div className="font-medium">{getCurrentAmount(portfolio)} $</div> */}
              <div className="font-medium">
                {formatWithCommas(
                  Number(portfolio.metrics.finalAmount).toFixed(2),
                )}{' '}
                $
              </div>

              <span className="text-sm">
                {portfolio.assets.length}개의 자산
              </span>
              <ul className="flex gap-2 text-muted-foreground text-sm">
                {portfolio.assets.map((asset) => (
                  <li key={asset.id}>
                    <CustomTooltip
                      contentClass="bg-black text-white p-2 rounded-md"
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
    <div className="flex flex-col w-full items-center gap-6 bg-card rounded-xl border border-border p-10">
      <p className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed">
        과거 데이터를 기반으로 포트폴리오 성과를 미리 확인하고, 데이터 기반의
        투자 결정을 내려보세요.
      </p>
      <Button size="lg" className="w-full max-w-xs" onClick={handleMoveToCreatePortfolio}>
        포트폴리오 만들기
      </Button>
    </div>
  )
}

export default PortfolioList
