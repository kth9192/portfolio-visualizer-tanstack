import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { summarizeBenchmarks } from './analysisContext'

// 월말 가치만 쓴다. 나머지 필드는 계산에 쓰지 않는다
const points = (entries: [string, number][]) =>
  entries.map(([yearMonth, portfolioValue]) => ({ yearMonth, portfolioValue }) as PortfolioSimulationMonthData)

describe('summarizeBenchmarks', () => {
  it('포트폴리오와 같은 달 범위만 쓴다', () => {
    const row = (year_month: string, cumulative_value: number) => ({
      symbol: 'VTI',
      year_month,
      cumulative_value,
      monthly_return: 0,
      close: 0,
    })
    const result = summarizeBenchmarks(
      [row('2019-12', 50), row('2020-01', 100), row('2020-02', 80), row('2020-03', 120)],
      points([
        ['2020-01', 1],
        ['2020-03', 1],
      ]),
    )
    expect(result).toHaveLength(1)
    expect(result[0].symbol).toBe('VTI')
    expect(result[0].totalReturn).toBeCloseTo(0.2)
    expect(result[0].mdd).toBeCloseTo(-0.2)
  })
})
