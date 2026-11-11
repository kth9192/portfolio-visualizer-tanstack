import LineChart from '#/components/chart/lineChart'
import SectionTitle from '#/components/sectionTitle'
import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { dividendIncome } from '#/lib/finance/analysis'
import { formatUsd } from '#/lib/utils'
import { useMemo } from 'react'
import { buildDividendOptions, formatYield } from './dividendCardModel'

const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

// 배당(2차 분석). 누적 수익률 차트와 같은 시뮬레이션(종목별 보유 금액)과 월별 가격(종가·배당)으로 계산한다
function DividendCard({
  points,
  prices,
  status,
}: {
  points: PortfolioSimulationMonthData[]
  prices: EtfPriceMonthlyDTO[]
  status: 'loading' | 'error' | 'ready'
}) {
  const result = useMemo(() => dividendIncome(points, prices), [points, prices])
  const options = useMemo(() => buildDividendOptions(result.years), [result])
  const apexSeries = useMemo(
    () => [
      {
        name: '받은 배당',
        data: result.years.map((row) => Number(row.amount.toFixed(2))),
      },
    ],
    [result],
  )

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="배당"
        info={
          <>
            <p>
              시작 금액으로 투자했을 때 받은 배당입니다. 달마다 종목별 보유 금액
              × 그달 주당 배당 ÷ 직전 달 종가로 셉니다. 배당률은 그해 배당 ÷
              그해 시작 가치(최근 12개월은 ÷ 마지막 달 가치)입니다.
            </p>
            <p className="text-muted-foreground">
              누적 수익률은 배당을 다시 투자했다고 보고 계산하므로, 이 금액도
              「받아서 다시 투자한 배당」입니다. 지급한 달 기준이라 배당락일과
              몇 주 어긋날 수 있고, 첫 달(매수한 달)은 세지 않습니다.
            </p>
          </>
        }
      />

      {status === 'loading' ? (
        <div role="status" className={`h-56 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">배당을 계산하는 중입니다</span>
        </div>
      ) : result.years.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          기간이 짧아 계산하지 않습니다.
        </p>
      ) : (
        <>
          <p className="text-sm text-foreground">
            최근 12개월 배당{' '}
            {result.trailing ? (
              <>
                <span className="font-medium">
                  {formatUsd(result.trailing.amount)}
                </span>
                <span className="text-muted-foreground">
                  {' '}
                  · 배당률 {formatYield(result.trailing.yield)}
                </span>
              </>
            ) : (
              <>
                <span className="font-medium">—</span>
                <span className="text-muted-foreground">
                  {' '}
                  · 기간이 12개월보다 짧습니다
                </span>
              </>
            )}
          </p>
          <div className="h-56 w-full">
            <LineChart
              key={result.years.map((row) => row.year).join(',')}
              type="bar"
              options={options}
              series={apexSeries}
              containerClass="w-full h-full"
            />
          </div>
        </>
      )}
    </section>
  )
}

export default DividendCard
