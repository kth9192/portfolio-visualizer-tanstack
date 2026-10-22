import { startOfDay, subYears } from 'date-fns'

import useBacktestingMonthly from './query/useBacktestingMonthly'
import type { PortfolioAssetPackage } from '#/interface/dto/portfolio'
import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  buildMonthlyPriceMap,
  simulateMonthlyPortfolio,
} from '#/lib/finance/simulation'

interface useMonthlySeriesProps {
  portfolio: PortfolioAssetPackage[]
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
  initialAmount: number
}

export interface MonthlySeriesPoint {
  name: string
  year_month: string
  cumulativeReturn: number
  cumulativeReturnsPercent: number
  portfolio_value: number
  monthlyReturn: number
}

const toYearMonthNumber = (date: Date) =>
  date.getFullYear() * 100 + date.getMonth() + 1

// Home 「벤치마크 비교」의 추천 포트폴리오 선. 백테스트와 같은 시뮬레이션(src/lib/finance/simulation.ts)을 쓴다
export const useMonthlySeries = ({
  portfolio,
  startDate,
  endDate,
  rebalanceFrequency,
  initialAmount,
}: useMonthlySeriesProps): MonthlySeriesPoint[][] => {
  // 자산당 기간내 월별 데이터를 가져옴
  const { data: backtestingMonthlyData } = useBacktestingMonthly({
    req: {
      ticker: portfolio.flatMap((portfolioInfo) =>
        portfolioInfo.assets.map((asset) => asset.symbol),
      ),
      startDate: startOfDay(subYears(new Date(), 3)),
      endDate: startOfDay(new Date()),
      rebalanceFrequency,
    },
  })

  if (!backtestingMonthlyData || backtestingMonthlyData.length === 0) return []

  // 기간(년월) 안의 데이터만 쓴다
  const startYearMonth = toYearMonthNumber(startDate)
  const endYearMonth = toYearMonthNumber(endDate)
  const priceMap = buildMonthlyPriceMap(
    backtestingMonthlyData.filter((data) => {
      const [year, month] = data.year_month.split('-').map(Number)
      const yearMonth = year * 100 + month
      return yearMonth >= startYearMonth && yearMonth <= endYearMonth
    }),
  )

  return portfolio.map((portfolioInfo) =>
    simulateMonthlyPortfolio({
      priceMap,
      assets: portfolioInfo.assets,
      initialAmount,
      rebalanceFrequency,
    }).map((point) => ({
      name: portfolioInfo.name,
      year_month: point.yearMonth,
      cumulativeReturn: point.cumulativeReturn,
      cumulativeReturnsPercent: point.cumulativeReturnsPercent,
      portfolio_value: point.portfolioValue,
      monthlyReturn: point.monthlyReturn,
    })),
  )
}
