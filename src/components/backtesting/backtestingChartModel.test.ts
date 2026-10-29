import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import {
  buildBenchmarkSeriesItems,
  buildPortfolioSeriesItem,
  DEFAULT_PORTFOLIO_LABEL,
  getActualStartDate,
} from './backtestingChartModel'

const point = (
  yearMonth: string,
  percent: number,
): PortfolioSimulationMonthData => ({
  yearMonth,
  portfolioValue: 10000 * (1 + percent / 100),
  cumulativeReturn: percent / 100,
  cumulativeReturnsPercent: percent,
  monthlyReturn: 0,
})

const points = [point('2024-01', 0), point('2024-02', 5), point('2024-03', 8)]

describe('백테스트 차트 계열', () => {
  it('내 포트폴리오는 실선이고 이름이 비면 기본 이름을 쓴다', () => {
    const item = buildPortfolioSeriesItem('  ', points)
    expect(item.name).toBe(DEFAULT_PORTFOLIO_LABEL)
    expect(item.kind).toBe('portfolio')
    expect(item.dashArray).toBe(0)
    expect(item.valueByMonth.get(new Date('2024-02-01').getTime())).toBe(5)
  })

  it('벤치마크는 포트폴리오 기간으로 자르고 첫 달을 0%로 맞춘다', () => {
    const [vti] = buildBenchmarkSeriesItems(
      [
        { symbol: 'VTI', year_month: '2023-12', cumulative_value: 90 },
        { symbol: 'VTI', year_month: '2024-02', cumulative_value: 110 },
        { symbol: 'VTI', year_month: '2024-01', cumulative_value: 100 },
        { symbol: 'VTI', year_month: '2024-04', cumulative_value: 130 },
      ],
      points,
    )
    expect(vti.kind).toBe('benchmark')
    expect(vti.dashArray).toBeGreaterThan(0)
    expect(vti.data.map((p) => Math.round(p.y))).toEqual([0, 10])
  })

  it('포트폴리오 결과가 없으면 벤치마크도 그리지 않는다', () => {
    expect(
      buildBenchmarkSeriesItems(
        [{ symbol: 'VTI', year_month: '2024-01', cumulative_value: 100 }],
        [],
      ),
    ).toEqual([])
  })
})

describe('저장할 시작일', () => {
  it('실제 계산이 시작된 달의 1일이다', () => {
    expect(getActualStartDate(points, new Date(2000, 0, 1))).toEqual(
      new Date(2024, 0, 1),
    )
  })

  it('결과가 없으면 입력 시작일을 그대로 쓴다', () => {
    const fallback = new Date(2000, 0, 1)
    expect(getActualStartDate([], fallback)).toBe(fallback)
  })
})
