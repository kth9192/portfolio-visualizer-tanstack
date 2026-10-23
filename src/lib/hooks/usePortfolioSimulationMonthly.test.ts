// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import usePortfolioSimulationMonthly from './usePortfolioSimulationMonthly'

describe('백테스트 후 비중 변경', () => {
  it('범위를 벗어난 비중으로 바꾸면 결과를 지우고 정상 비중에서 다시 계산한다', () => {
    const { result, rerender, unmount } = renderHook(
      ({ weights }: { weights: number[] }) =>
        usePortfolioSimulationMonthly({
          data: [
            { symbol: 'A', year_month: '2025-01', adj_close: 100 },
            { symbol: 'B', year_month: '2025-01', adj_close: 100 },
            { symbol: 'A', year_month: '2025-02', adj_close: 200 },
            { symbol: 'B', year_month: '2025-02', adj_close: 100 },
          ].map((row) => ({
            ...row,
            open: row.adj_close,
            high: row.adj_close,
            low: row.adj_close,
            close: row.adj_close,
            volume: 0,
            dividend: 0,
          })),
          assets: weights.map((weight, index) => ({
            symbol: ['A', 'B'][index],
            weight,
            shares: 0,
          })),
          initialAmount: 1000,
          setting: {
            startDate: new Date(2025, 0, 1),
            endDate: new Date(2025, 1, 1),
            rebalanceFrequency: RebalanceFrequency.MONTHLY,
          },
        }),
      { initialProps: { weights: [0.5, 0.5] } },
    )

    expect(result.current.at(-1)?.portfolioValue).toBe(1500)
    rerender({ weights: [1.2, -0.2] })
    expect(result.current).toEqual([])
    rerender({ weights: [0.6, 0.4] })
    expect(result.current.at(-1)?.portfolioValue).toBe(1600)
    unmount()
  })
})
