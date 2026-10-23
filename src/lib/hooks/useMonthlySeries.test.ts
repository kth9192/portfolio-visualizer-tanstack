// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { useMonthlySeries } from './useMonthlySeries'

vi.mock('./query/useBacktestingMonthly', () => ({
  default: () => ({
    data: [
      [100, 100],
      [200, 100],
      [200, 50],
      [100, 50],
      [100, 100],
      [200, 100],
      [100, 100],
    ].flatMap(([a, b], index) => {
      const year_month = `2025-${String(index + 1).padStart(2, '0')}`
      return [
        { year_month, symbol: 'A', adj_close: a },
        { year_month, symbol: 'B', adj_close: b },
      ]
    }),
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}))

describe('홈 전략별 리밸런싱', () => {
  it('같은 구성의 전략도 각자 월간·분기별·반기별 주기로 계산한다', () => {
    const frequencies = [
      RebalanceFrequency.MONTHLY,
      RebalanceFrequency.QUARTERLY,
      RebalanceFrequency.SEMIANNUALLY,
    ]
    const { result, unmount } = renderHook(() =>
      useMonthlySeries({
        portfolio: frequencies.map((rebalanceFrequency) => ({
          name: rebalanceFrequency,
          assets: [
            { symbol: 'A', weight: 0.5, shares: 0 },
            { symbol: 'B', weight: 0.5, shares: 0 },
          ],
          rebalanceFrequency,
        })),
        startDate: new Date(2025, 0, 1),
        endDate: new Date(2025, 6, 1),
        initialAmount: 1000,
      }),
    )

    const series = result.current.data
    expect(series.map((points) => points.length)).toEqual([7, 7, 7])
    expect(series[0].at(-1)?.portfolio_value).toBeCloseTo(1423.828125)
    expect(series[1].at(-1)?.portfolio_value).toBeCloseTo(1406.25)
    expect(series[2].at(-1)?.portfolio_value).toBeCloseTo(1125)
    unmount()
  })
})
