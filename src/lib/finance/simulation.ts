import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'

// 월간 포트폴리오 시뮬레이션(백테스트·상세·Home이 모두 이 함수를 쓴다).
// 규칙(docs/decisions.md 2026-10-22 시뮬레이션 단일화):
// - 소수 주로 비중대로 정확히 투자한다(현금 0). 수정 종가가 배당 재투자를 전제하기 때문이다
// - 첫 달 월말 가격으로 매수하고, 리밸런싱 달에는 그달 가격으로 목표 비중에 다시 맞춘다
// - 모든 자산의 가격이 있는 달만 쓴다
// - 적립액은 첫 달을 뺀 매달 그달 월말 가격으로 목표 비중대로 산다. 지표는 performanceValue로 잰다

/** year_month → symbol → 가격(수정 종가) */
export type MonthlyPriceMap = Record<string, Record<string, number>>

export interface SimulationAsset {
  symbol: string
  weight: number
}

/** 월별 가격 행 → 가격 맵. 가격이 0 이하인 행은 건너뛴다 */
export const buildMonthlyPriceMap = (
  rows: { year_month: string; symbol: string; adj_close: number }[],
): MonthlyPriceMap => {
  const map: MonthlyPriceMap = {}
  for (const row of rows) {
    if (!row.year_month || !row.symbol || !(row.adj_close > 0)) continue
    map[row.year_month] ??= {}
    map[row.year_month][row.symbol] = row.adj_close
  }
  return map
}

/** 모든 종목의 가격이 있는 달(오름차순) */
export const getCommonMonths = (
  priceMap: MonthlyPriceMap,
  symbols: string[],
): string[] =>
  Object.keys(priceMap)
    .sort()
    .filter((month) =>
      symbols.every((symbol) => (priceMap[month][symbol] ?? 0) > 0),
    )

/** 리밸런싱 달인지. 첫 달은 매수 달이라 리밸런싱하지 않는다 */
export const shouldRebalance = (
  yearMonth: string,
  index: number,
  frequency: RebalanceFrequency,
): boolean => {
  if (index === 0) return false
  const month = Number(yearMonth.split('-')[1])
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

const sharesAtTarget = (
  assets: SimulationAsset[],
  total: number,
  prices: Record<string, number>,
) =>
  new Map(assets.map((a) => [a.symbol, (a.weight * total) / prices[a.symbol]]))

const valueOf = (
  assets: SimulationAsset[],
  shares: Map<string, number>,
  prices: Record<string, number>,
) =>
  assets.reduce(
    (sum, a) => sum + (shares.get(a.symbol) ?? 0) * prices[a.symbol],
    0,
  )

export const simulateMonthlyPortfolio = ({
  priceMap,
  assets,
  initialAmount,
  rebalanceFrequency,
  monthlyContribution = 0,
}: {
  priceMap: MonthlyPriceMap
  assets: SimulationAsset[]
  initialAmount: number
  rebalanceFrequency: RebalanceFrequency
  monthlyContribution?: number
}): PortfolioSimulationMonthData[] => {
  if (
    !assets.length ||
    !(initialAmount > 0) ||
    !Number.isFinite(monthlyContribution) ||
    monthlyContribution < 0
  )
    return []
  const months = getCommonMonths(
    priceMap,
    assets.map((a) => a.symbol),
  )
  if (!months.length) return []

  let shares = sharesAtTarget(assets, initialAmount, priceMap[months[0]])
  let units = initialAmount
  let invested = 0
  let prevValue = initialAmount
  const result: PortfolioSimulationMonthData[] = []

  months.forEach((yearMonth, index) => {
    const prices = priceMap[yearMonth]
    const valueBefore = valueOf(assets, shares, prices)
    const unitsBefore = units
    const contribution = index === 0 ? initialAmount : monthlyContribution
    const hasContribution = index > 0 && monthlyContribution > 0
    if (hasContribution) {
      units += (monthlyContribution * unitsBefore) / valueBefore
      for (const a of assets) {
        shares.set(
          a.symbol,
          (shares.get(a.symbol) ?? 0) +
            (a.weight * monthlyContribution) / prices[a.symbol],
        )
      }
    }
    invested += contribution
    const portfolioValue = hasContribution
      ? valueOf(assets, shares, prices)
      : valueBefore

    // 그달 가격으로 평가한 뒤 목표 비중으로 다시 나눈다(가치는 그대로다)
    if (shouldRebalance(yearMonth, index, rebalanceFrequency)) {
      shares = sharesAtTarget(assets, portfolioValue, prices)
    }
    // 다음 달을 들고 가는 종목별 금액(리밸런싱 뒤). 배당 금액 계산이 쓴다
    const holdingValues = Object.fromEntries(
      assets.map((a) => [
        a.symbol,
        (shares.get(a.symbol) ?? 0) * prices[a.symbol],
      ]),
    )

    const performanceValue = valueBefore * (initialAmount / unitsBefore)
    const cumulativeReturn = performanceValue / initialAmount - 1
    result.push({
      yearMonth,
      cumulativeReturn,
      cumulativeReturnsPercent: cumulativeReturn * 100,
      portfolioValue,
      monthlyReturn: index === 0 ? 0 : valueBefore / prevValue - 1,
      holdingValues,
      contribution,
      invested,
      performanceValue,
    })
    prevValue = portfolioValue
  })

  return result
}

/** 한 종목의 월 수익률(가격이 이어지는 달끼리만) */
export const assetMonthlyReturns = (
  priceMap: MonthlyPriceMap,
  symbol: string,
): number[] => {
  const months = Object.keys(priceMap).sort()
  const returns: number[] = []
  for (let i = 1; i < months.length; i++) {
    const prev = priceMap[months[i - 1]][symbol]
    const curr = priceMap[months[i]][symbol]
    if (prev > 0 && curr > 0) returns.push(curr / prev - 1)
  }
  return returns
}
