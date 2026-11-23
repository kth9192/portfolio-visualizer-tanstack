import { describe, expect, it } from 'vitest'
import {
  calculateCAGR,
  calculateMaximumDrawdown,
  calculateMoneyWeightedReturn,
  calculateRiskRatios,
  downsideDeviation,
  annualizedReturnAndRisk,
  calculateMonthlyPortfolioMetrics,
  formatPeriodMonths,
  periodReturns,
  sampleStdDev,
} from './metrics'

describe('periodReturns', () => {
  it('값 n개 → 수익률 n-1개(앞에 0을 넣지 않는다)', () => {
    const r = periodReturns([100, 110, 99])
    expect(r).toHaveLength(2)
    expect(r[0]).toBeCloseTo(0.1)
    expect(r[1]).toBeCloseTo(-0.1)
  })

  it('값이 1개 이하면 빈 배열', () => {
    expect(periodReturns([100])).toEqual([])
  })
})

describe('sampleStdDev', () => {
  it('n-1로 나눈다', () => {
    // [2,4,4,4,5,5,7,9] 모집단 표준편차 2, 표본 표준편차 √(32/7)
    expect(sampleStdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(
      Math.sqrt(32 / 7),
    )
  })

  it('값이 2개 미만이면 0', () => {
    expect(sampleStdDev([0.1])).toBe(0)
  })
})

describe('calculateCAGR', () => {
  it.each([
    ['2배, 2년', 100, 200, 2, Math.SQRT2 - 1],
    ['10% 1년', 100, 110, 1, 0.1],
    ['35개월(소수 연도)', 100, 150, 35 / 12, Math.pow(1.5, 12 / 35) - 1],
    ['기간 0', 100, 150, 0, 0],
    ['시작값 0', 0, 150, 2, 0],
  ])('%s', (_, start, end, years, expected) => {
    expect(calculateCAGR(start, end, years)).toBeCloseTo(expected, 10)
  })
})

describe('calculateMaximumDrawdown', () => {
  it('고점 대비 최대 하락률', () => {
    expect(calculateMaximumDrawdown([100, 120, 90, 130, 104])).toBeCloseTo(
      -0.25,
    )
  })

  it('하락이 없으면 0', () => {
    expect(calculateMaximumDrawdown([100, 110, 120])).toBe(0)
  })
})

describe('calculateMonthlyPortfolioMetrics', () => {
  it('매달 1%씩 36개월: CAGR=(1.01^36)^(1/3)-1, 변동성 0', () => {
    const values = Array.from({ length: 37 }, (_, i) => 100 * 1.01 ** i)
    const m = calculateMonthlyPortfolioMetrics(values)
    expect(m.totalReturn).toBeCloseTo(1.01 ** 36 - 1, 10)
    expect(m.cagr).toBeCloseTo(1.01 ** 12 - 1, 10)
    expect(m.volatility).toBeCloseTo(0, 10)
    expect(m.sharpRatio).toBe(0)
    expect(m.mdd).toBe(0)
  })

  it('35개월이면 연도를 내림하지 않는다(2년이 아니라 35/12년)', () => {
    const values = Array.from({ length: 36 }, (_, i) => 100 + i)
    const m = calculateMonthlyPortfolioMetrics(values)
    expect(m.cagr).toBeCloseTo(Math.pow(135 / 100, 12 / 35) - 1, 10)
  })

  it('변동성은 월 수익률 표본 표준편차 × √12, 샤프 = CAGR / 변동성', () => {
    const values = [100, 110, 99, 108.9, 98.01]
    const returns = [0.1, -0.1, 0.1, -0.1]
    const m = calculateMonthlyPortfolioMetrics(values)
    expect(m.volatility).toBeCloseTo(sampleStdDev(returns) * Math.sqrt(12), 10)
    expect(m.sharpRatio).toBeCloseTo(m.cagr / m.volatility, 10)
    expect(m.mdd).toBeCloseTo((98.01 - 110) / 110, 10)
  })

  it('값이 2개 미만이면 모두 0', () => {
    expect(calculateMonthlyPortfolioMetrics([100])).toEqual({
      totalReturn: 0,
      cagr: 0,
      mdd: 0,
      volatility: 0,
      sharpRatio: 0,
    })
  })
})

describe('downsideDeviation', () => {
  it('0 아래 달만 제곱해 전체 개월 수로 나누고 √12로 연환산한다', () => {
    // sqrt(0.1² / 3) × √12 = 0.2
    expect(downsideDeviation([0.1, -0.1, 0.2])).toBeCloseTo(0.2)
  })

  it('하락한 달이 없거나 수익률이 없으면 0', () => {
    expect(downsideDeviation([0.1, 0.2])).toBe(0)
    expect(downsideDeviation([])).toBe(0)
  })
})

describe('calculateRiskRatios', () => {
  it('소르티노 = CAGR ÷ 하방 편차, 칼마 = CAGR ÷ |MDD|', () => {
    // 3개월 수익률 0.1, -0.1, 0.2222 → CAGR = 1.21^4 - 1, 하방 편차 0.2, MDD -0.1
    const cagr = 1.21 ** 4 - 1
    const result = calculateRiskRatios([100, 110, 99, 121])
    expect(result.sortino).toBeCloseTo(cagr / 0.2)
    expect(result.calmar).toBeCloseTo(cagr / 0.1)
  })

  it('하락한 달·낙폭이 없으면 둘 다 null', () => {
    expect(calculateRiskRatios([100, 110, 121])).toEqual({ sortino: null, calmar: null })
  })
})

describe('calculateMoneyWeightedReturn', () => {
  it('I1 12개월 동안 100이 110이 되면 연 수익률은 0.1이다', () => {
    const points = Array.from({ length: 13 }, (_, i) => ({
      contribution: i === 0 ? 100 : 0,
      portfolioValue: i === 12 ? 110 : 100,
    }))
    expect(calculateMoneyWeightedReturn(points)).toBeCloseTo(0.1, 9)
  })

  it('I2 일시불의 금액가중수익률은 CAGR과 같다', () => {
    const values = [1000, 1500, 1250]
    const points = values.map((portfolioValue, i) => ({
      contribution: i === 0 ? 1000 : 0,
      portfolioValue,
    }))
    expect(calculateMoneyWeightedReturn(points)).toBeCloseTo(
      calculateMonthlyPortfolioMetrics(values).cagr,
      9,
    )
  })

  it('I4 240개월 동안 매달 넣은 돈이 모두 월 1%로 불어나면 연 1.01^12 - 1', () => {
    // 긴 기간에서 (1 + r) ** t가 넘치지 않는지(구간 하한 -0.99에서 -100%가 나왔던 결함)
    const months = 240
    const contributions = Array.from({ length: months + 1 }, (_, t) =>
      t === 0 ? 1000 : 100,
    )
    const finalValue = contributions.reduce(
      (sum, amount, t) => sum + amount * 1.01 ** (months - t),
      0,
    )
    const points = contributions.map((contribution, t) => ({
      contribution,
      portfolioValue: t === months ? finalValue : 0,
    }))
    expect(calculateMoneyWeightedReturn(points)).toBeCloseTo(1.01 ** 12 - 1, 9)
  })

  it('I3 점이 1개이거나 마지막 가치가 0이라 해가 없으면 null', () => {
    expect(
      calculateMoneyWeightedReturn([{ contribution: 100, portfolioValue: 100 }]),
    ).toBeNull()
    expect(
      calculateMoneyWeightedReturn([
        { contribution: 100, portfolioValue: 100 },
        { contribution: 0, portfolioValue: 0 },
      ]),
    ).toBeNull()
  })
})

describe('formatPeriodMonths', () => {
  it.each([
    [35, '2년 11개월'],
    [24, '2년'],
    [5, '5개월'],
    [0, '-'],
  ])('%d', (months, expected) => {
    expect(formatPeriodMonths(months)).toBe(expected)
  })
})

describe('annualizedReturnAndRisk', () => {
  it('매달 1%씩 24개월: 연 수익률 (1.01^12-1)×100, 변동성 0', () => {
    const r = annualizedReturnAndRisk(Array.from({ length: 24 }, () => 0.01))
    expect(r.annualizedReturn).toBeCloseTo((1.01 ** 12 - 1) * 100, 8)
    expect(r.annualizedRisk).toBeCloseTo(0, 8)
  })

  it('변동성은 표본 표준편차 × √12 × 100', () => {
    const returns = [0.1, -0.1, 0.05, -0.05]
    expect(annualizedReturnAndRisk(returns).annualizedRisk).toBeCloseTo(
      sampleStdDev(returns) * Math.sqrt(12) * 100,
      10,
    )
  })

  it('수익률이 2개 미만이면 0', () => {
    expect(annualizedReturnAndRisk([0.1])).toEqual({
      annualizedReturn: 0,
      annualizedRisk: 0,
    })
  })
})
