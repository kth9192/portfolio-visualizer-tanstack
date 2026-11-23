import { describe, expect, it } from 'vitest'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { calculateMoneyWeightedReturn } from '#/lib/finance/metrics'
import { simulateMonthlyPortfolio } from '#/lib/finance/simulation'
import { buildContributionSummary } from './contribution'

const points = simulateMonthlyPortfolio({
  priceMap: {
    '2024-01': { A: 100, B: 100 },
    '2024-02': { A: 200, B: 100 },
    '2024-03': { A: 200, B: 50 },
  },
  assets: [{ symbol: 'A', weight: 0.5 }, { symbol: 'B', weight: 0.5 }],
  rebalanceFrequency: RebalanceFrequency.ANNUALLY,
  initialAmount: 1000,
  monthlyContribution: 100,
})

describe('buildContributionSummary', () => {
  it('적립액이 0 이하이거나 점이 2개 미만이면 null', () => {
    expect(buildContributionSummary(points, 0)).toBeNull()
    expect(buildContributionSummary(points, -100)).toBeNull()
    expect(buildContributionSummary([], 100)).toBeNull()
    expect(buildContributionSummary(points.slice(0, 1), 100)).toBeNull()
  })

  it('적립 횟수·원금·평가 금액·손익·IRR을 요약한다', () => {
    expect(buildContributionSummary(points, 100)).toEqual({
      monthly: 100,
      months: 2,
      invested: 1200,
      finalValue: 1425,
      gain: 225,
      gainRate: 0.1875,
      irr: calculateMoneyWeightedReturn(
        points.map((p) => ({ contribution: p.contribution ?? 0, portfolioValue: p.portfolioValue })),
      ),
    })
  })
})
