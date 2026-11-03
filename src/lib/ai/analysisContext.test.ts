import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { maxDrawdown, summarizeBenchmarks, yearlyReturns } from './analysisContext'

// 월말 가치만 쓴다. 나머지 필드는 계산에 쓰지 않는다
const points = (entries: [string, number][]) =>
  entries.map(([yearMonth, portfolioValue]) => ({ yearMonth, portfolioValue }) as PortfolioSimulationMonthData)

describe('yearlyReturns', () => {
  it('직전 해 마지막 달(첫 해는 시작 달) 대비로 계산하고 달 수를 센다', () => {
    const result = yearlyReturns(
      points([
        ['2020-11', 100],
        ['2020-12', 110],
        ['2021-06', 99],
        ['2021-12', 121],
      ]),
    )
    expect(result).toEqual([
      { year: '2020', return: expect.closeTo(0.1), months: 1 },
      { year: '2021', return: expect.closeTo(0.1), months: 2 },
    ])
  })
})

describe('maxDrawdown', () => {
  it('가장 깊은 낙폭의 고점·저점·회복 달을 찾는다', () => {
    const result = maxDrawdown(
      points([
        ['2020-01', 100],
        ['2020-02', 120],
        ['2020-03', 90],
        ['2020-04', 110],
        ['2020-05', 125],
      ]),
    )
    expect(result).toEqual({
      depth: expect.closeTo(-0.25),
      peakMonth: '2020-02',
      troughMonth: '2020-03',
      recoveryMonth: '2020-05',
    })
  })

  it('회복하지 못하면 recoveryMonth는 null, 낙폭이 없으면 null', () => {
    expect(maxDrawdown(points([['2020-01', 100], ['2020-02', 80]]))?.recoveryMonth).toBeNull()
    expect(maxDrawdown(points([['2020-01', 100], ['2020-02', 120]]))).toBeNull()
  })
})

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
