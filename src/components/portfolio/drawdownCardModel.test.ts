import { describe, expect, it } from 'vitest'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import {
  drawdownAxis,
  drawdownSummary,
  toDrawdownItems,
} from './drawdownCardModel'

const item = (ys: number[]) =>
  ({
    key: 'p',
    data: ys.map((y, index) => ({ x: index, y })),
  }) as unknown as ChartSeriesItem

describe('toDrawdownItems', () => {
  it('누적 수익률(%)을 고점 대비 하락률(%)로 바꾼다', () => {
    // 가치 100 → 110 → 99 → 121
    const [result] = toDrawdownItems([item([0, 10, -1, 21])])
    expect(result.data.map((p) => p.y)).toEqual([0, 0, expect.closeTo(-10), 0])
    expect(result.valueByMonth.get(2)).toBeCloseTo(-10)
  })
})

describe('drawdownAxis', () => {
  it('5%p 단위로 내리고 눈금 수를 맞춘다', () => {
    expect(drawdownAxis([item([0, -11.3])])).toEqual({
      min: -15,
      tickAmount: 3,
    })
    expect(drawdownAxis([item([0, -0.5])])).toEqual({ min: -5, tickAmount: 1 })
  })

  it('40% 넘게 빠지면 10%p 단위', () => {
    expect(drawdownAxis([item([0, -52])])).toEqual({ min: -60, tickAmount: 6 })
  })
})

describe('drawdownSummary', () => {
  it('회복까지의 개월 수를 고점 달부터 센다', () => {
    expect(
      drawdownSummary({
        depth: -0.0561,
        peakMonth: '2026-02',
        troughMonth: '2026-03',
        recoveryMonth: '2026-04',
      }),
    ).toEqual({
      depthText: '-5.61%',
      periodText: '2026.02 고점 → 2026.03 저점 · 2026.04 회복(2개월)',
    })
  })

  it('회복 전이면 그렇게 쓴다', () => {
    expect(
      drawdownSummary({
        depth: -0.2,
        peakMonth: '2025-12',
        troughMonth: '2026-03',
        recoveryMonth: null,
      }).periodText,
    ).toBe('2025.12 고점 → 2026.03 저점 · 아직 회복 전')
  })
})
