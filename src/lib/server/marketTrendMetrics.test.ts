import { describe, expect, it } from 'vitest'
import { computeTrendMetrics } from './marketTrendMetrics'
import type { TrendPoint } from './marketTrendMetrics'

const DAY_MS = 24 * 60 * 60 * 1000
const start2Y = new Date('2024-10-26')
const start1Y = new Date('2025-10-26')

// start부터 하루 간격으로 n개. 값은 인덱스로 정한다
const series = (
  start: Date,
  n: number,
  price: (i: number) => number,
  volume: (i: number) => number,
): TrendPoint[] =>
  Array.from({ length: n }, (_, i) => ({
    date: new Date(start.getTime() + i * DAY_MS),
    adjclose: price(i),
    volume: volume(i),
  }))

describe('computeTrendMetrics', () => {
  it('2년 수익률은 기간 첫 가격과 마지막 가격으로 계산한다', () => {
    const points = series(
      new Date('2024-10-28'),
      730,
      (i) => (i < 729 ? 100 : 150),
      () => 1,
    )
    expect(computeTrendMetrics(points, start2Y, start1Y).totalReturn2Y).toBe(50)
  })

  it('회전율 변화는 최근 63일 평균 거래량을 1년 평균과 비교한다', () => {
    // 1년 구간 365일 중 마지막 63일만 거래량 2배
    const points = series(
      start1Y,
      365,
      () => 100,
      (i) => (i >= 302 ? 200 : 100),
    )
    // 최근 평균 200 ÷ 1년 평균 (200×63 + 100×302) / 365 = 1.7056
    expect(computeTrendMetrics(points, start2Y, start1Y).turnoverChange).toBe(
      70.56,
    )
  })

  it('가격이 올라도 거래량이 같으면 회전율 변화는 0이다', () => {
    const points = series(
      start1Y,
      365,
      (i) => 100 + i,
      () => 1000,
    )
    expect(computeTrendMetrics(points, start2Y, start1Y).turnoverChange).toBe(0)
  })

  it('모멘텀은 최근 21거래일을 빼고 1년 전 가격과 비교한다', () => {
    // 1년 첫날 100, 마지막에서 21거래일 전(인덱스 343) 120, 그 뒤 21일은 200으로 급등
    const points = series(
      start1Y,
      365,
      (i) => (i === 0 ? 100 : i <= 343 ? 120 : 200),
      () => 1,
    )
    expect(computeTrendMetrics(points, start2Y, start1Y).momentum).toBe(20)
  })

  it('기간 시작보다 10일 넘게 늦게 시작한 데이터는 해당 기간 값을 비운다', () => {
    const points = series(
      new Date('2026-07-13'),
      100,
      () => 100,
      () => 1,
    )
    expect(computeTrendMetrics(points, start2Y, start1Y)).toEqual({
      totalReturn2Y: null,
      turnoverChange: null,
      momentum: null,
    })
  })

  it('1년치만 있으면 2년 수익률만 비운다', () => {
    const points = series(
      start1Y,
      365,
      () => 100,
      () => 1,
    )
    const metrics = computeTrendMetrics(points, start2Y, start1Y)
    expect(metrics.totalReturn2Y).toBeNull()
    expect(metrics.turnoverChange).toBe(0)
    expect(metrics.momentum).toBe(0)
  })
})
