import { useMemo } from 'react'
import type { ETFPriceMonthlyDTO } from '#/interface/dto/etf'
import type {
  PortfolioAssetReqDTO,
  PortfolioSettingReqDTO,
  PortfolioSimulationMonthData,
} from '#/interface/dto/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebanalceFrequency'

interface UsePortfolioSimulationMonthlyProps {
  data: ETFPriceMonthlyDTO[] | undefined
  initialAmount: number
  setting: PortfolioSettingReqDTO
  assets: PortfolioAssetReqDTO[]
}

type MonthlyPriceData = Record<string, Record<string, number>>

function buildPriceMap(data: ETFPriceMonthlyDTO[]): MonthlyPriceData {
  const map: MonthlyPriceData = {}
  for (const item of data) {
    if (!item.year_month || !item.symbol || item.adj_close <= 0) continue
    if (!map[item.year_month]) map[item.year_month] = {}
    map[item.year_month][item.symbol] = item.adj_close
  }
  return map
}

function getCommonMonths(
  priceMap: MonthlyPriceData,
  assets: PortfolioAssetReqDTO[],
): string[] {
  const symbols = assets.map((a) => a.symbol)
  return Object.keys(priceMap)
    .sort()
    .filter((month) => {
      const prices = priceMap[month]
      return prices && symbols.every((s) => (prices[s] ?? 0) > 0)
    })
}

function shouldRebalance(
  yearMonth: string,
  index: number,
  frequency: RebalanceFrequency,
): boolean {
  if (index === 0) return false
  const month = parseInt(yearMonth.split('-')[1] ?? '0', 10)
  switch (frequency) {
    case RebalanceFrequency.MONTHLY:
      return true
    case RebalanceFrequency.QUARTERLY:
      return month % 3 === 0
    case RebalanceFrequency.SEMIANNUALLY:
      return month % 6 === 0
    case RebalanceFrequency.ANNUALLY:
      return month === 1
    default:
      return false
  }
}

function usePortfolioSimulationMonthly({
  data,
  initialAmount,
  setting,
  assets,
}: UsePortfolioSimulationMonthlyProps): PortfolioSimulationMonthData[] {
  return useMemo(() => {
    if (!data?.length || !assets.length) return []

    const priceMap = buildPriceMap(data)
    const months = getCommonMonths(priceMap, assets)
    if (!months.length) return []

    const firstPrices = priceMap[months[0]!]!
    let shares = new Map<string, number>(
      assets.map((a) => {
        const price = firstPrices[a.symbol] ?? 0
        return [
          a.symbol,
          price > 0 ? Math.floor((a.weight * initialAmount) / price) : 0,
        ]
      }),
    )
    let cash =
      initialAmount -
      assets.reduce((sum, a) => {
        const price = firstPrices[a.symbol] ?? 0
        return sum + (shares.get(a.symbol) ?? 0) * price
      }, 0)

    const result: PortfolioSimulationMonthData[] = []
    let prevValue = initialAmount

    for (let i = 0; i < months.length; i++) {
      const yearMonth = months[i]!
      const prices = priceMap[yearMonth]!

      if (shouldRebalance(yearMonth, i, setting.rebalanceFrequency)) {
        const total = assets.reduce(
          (sum, a) =>
            sum + (shares.get(a.symbol) ?? 0) * (prices[a.symbol] ?? 0),
          cash,
        )
        shares = new Map(
          assets.map((a) => {
            const price = prices[a.symbol] ?? 0
            return [a.symbol, price > 0 ? (a.weight * total) / price : 0]
          }),
        )
        cash = 0
      }

      const portfolioValue = assets.reduce(
        (sum, a) => sum + (shares.get(a.symbol) ?? 0) * (prices[a.symbol] ?? 0),
        cash,
      )
      const monthlyReturn =
        i === 0 ? 0 : (portfolioValue - prevValue) / prevValue
      const cumulativeReturn = (portfolioValue - initialAmount) / initialAmount

      result.push({
        yearMonth,
        cumulativeReturn,
        cumulativeReturnsPercent: cumulativeReturn * 100,
        portfolioValue,
        monthlyReturn,
      })

      prevValue = portfolioValue
    }

    return result
  }, [data, initialAmount, setting, assets])
}

export default usePortfolioSimulationMonthly
