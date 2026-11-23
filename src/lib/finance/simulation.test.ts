import { describe, expect, it } from 'vitest'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  assetMonthlyReturns,
  buildMonthlyPriceMap,
  getCommonMonths,
  shouldRebalance,
  simulateMonthlyPortfolio,
} from './simulation'

const row = (year_month: string, symbol: string, adj_close: number) => ({
  year_month,
  symbol,
  adj_close,
})

describe('buildMonthlyPriceMap / getCommonMonths', () => {
  it('0 이하 가격은 빼고, 모든 종목 가격이 있는 달만 남긴다', () => {
    const map = buildMonthlyPriceMap([
      row('2024-01', 'A', 10),
      row('2024-01', 'B', 20),
      row('2024-02', 'A', 11),
      row('2024-02', 'B', 0),
      row('2024-03', 'B', 22),
      row('2024-03', 'A', 12),
    ])
    expect(getCommonMonths(map, ['A', 'B'])).toEqual(['2024-01', '2024-03'])
  })
})

describe('shouldRebalance', () => {
  it.each([
    ['2024-01', 0, RebalanceFrequency.MONTHLY, false],
    ['2024-02', 1, RebalanceFrequency.MONTHLY, true],
    ['2024-03', 2, RebalanceFrequency.QUARTERLY, true],
    ['2024-04', 3, RebalanceFrequency.QUARTERLY, false],
    ['2024-06', 5, RebalanceFrequency.SEMIANNUALLY, true],
    ['2025-01', 12, RebalanceFrequency.ANNUALLY, true],
    ['2025-02', 13, RebalanceFrequency.ANNUALLY, false],
  ])('%s idx %d %s', (ym, idx, freq, expected) => {
    expect(shouldRebalance(ym, idx, freq)).toBe(expected)
  })
})

describe('simulateMonthlyPortfolio', () => {
  const priceMap = buildMonthlyPriceMap([
    row('2024-01', 'A', 100),
    row('2024-01', 'B', 100),
    row('2024-02', 'A', 200),
    row('2024-02', 'B', 100),
    row('2024-03', 'A', 200),
    row('2024-03', 'B', 50),
  ])
  const assets = [
    { symbol: 'A', weight: 0.5 },
    { symbol: 'B', weight: 0.5 },
  ]
  const run = (initialAmount: number, rebalanceFrequency: RebalanceFrequency) =>
    simulateMonthlyPortfolio({
      priceMap,
      assets,
      initialAmount,
      rebalanceFrequency,
    })

  it('S1 소수 주로 정확히 투자해 첫 달 가치 = 초기 금액(현금 0)', () => {
    expect(run(1000, RebalanceFrequency.ANNUALLY)[0]).toMatchObject({
      yearMonth: '2024-01',
      portfolioValue: 1000,
      cumulativeReturn: 0,
      monthlyReturn: 0,
    })
  })

  it('S2 리밸런싱 없음: A 5주·B 5주를 계속 보유', () => {
    const r = run(1000, RebalanceFrequency.ANNUALLY)
    // 2월: 5*200 + 5*100 = 1500, 3월: 5*200 + 5*50 = 1250
    expect(r.map((x) => x.portfolioValue)).toEqual([1000, 1500, 1250])
    expect(r[2].monthlyReturn).toBeCloseTo(1250 / 1500 - 1)
    expect(r[2].cumulativeReturnsPercent).toBeCloseTo(25)
  })

  it('S3 매월 리밸런싱: 2월 1500을 750/750으로 다시 나눈 뒤 3월 평가', () => {
    // 2월 리밸런싱 후 A 3.75주, B 7.5주 → 3월 3.75*200 + 7.5*50 = 1125
    expect(
      run(1000, RebalanceFrequency.MONTHLY).map((x) => x.portfolioValue),
    ).toEqual([1000, 1500, 1125])
  })

  it('S4 초기 금액이 달라도 수익률은 같다(소수 주)', () => {
    const a = run(1000, RebalanceFrequency.MONTHLY).map(
      (x) => x.cumulativeReturn,
    )
    const b = run(12345, RebalanceFrequency.MONTHLY).map(
      (x) => x.cumulativeReturn,
    )
    b.forEach((value, i) => expect(value).toBeCloseTo(a[i], 12))
  })

  it('S5 자산이 없거나 공통 달이 없으면 빈 배열', () => {
    expect(
      simulateMonthlyPortfolio({
        priceMap,
        assets: [],
        initialAmount: 1000,
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      }),
    ).toEqual([])
    expect(
      simulateMonthlyPortfolio({
        priceMap,
        assets: [{ symbol: 'C', weight: 1 }],
        initialAmount: 1000,
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      }),
    ).toEqual([])
  })
})

describe('simulateMonthlyPortfolio 적립식', () => {
  const priceMap = buildMonthlyPriceMap([
    row('2024-01', 'A', 100),
    row('2024-01', 'B', 100),
    row('2024-02', 'A', 200),
    row('2024-02', 'B', 100),
    row('2024-03', 'A', 200),
    row('2024-03', 'B', 50),
  ])
  const assets = [
    { symbol: 'A', weight: 0.5 },
    { symbol: 'B', weight: 0.5 },
  ]

  it.each([
    RebalanceFrequency.MONTHLY,
    RebalanceFrequency.QUARTERLY,
    RebalanceFrequency.SEMIANNUALLY,
    RebalanceFrequency.ANNUALLY,
  ])('D1 %s: 적립액 생략과 0은 정확히 같다', (rebalanceFrequency) => {
    const options = { priceMap, assets, initialAmount: 1000, rebalanceFrequency }
    const omitted = simulateMonthlyPortfolio(options)
    const zero = simulateMonthlyPortfolio({ ...options, monthlyContribution: 0 })
    expect(zero).toEqual(omitted)
    const existingFields = (points: typeof omitted) =>
      points.map((point) => ({
        yearMonth: point.yearMonth,
        cumulativeReturn: point.cumulativeReturn,
        cumulativeReturnsPercent: point.cumulativeReturnsPercent,
        portfolioValue: point.portfolioValue,
        monthlyReturn: point.monthlyReturn,
        holdingValues: point.holdingValues,
      }))
    expect(existingFields(zero)).toEqual(existingFields(omitted))
  })

  it('D2 리밸런싱 없이 매달 100을 넣은 손계산과 같다', () => {
    const result = simulateMonthlyPortfolio({
      priceMap,
      assets,
      initialAmount: 1000,
      rebalanceFrequency: RebalanceFrequency.ANNUALLY,
      monthlyContribution: 100,
    })
    const expected = [
      {
        portfolioValue: 1000,
        invested: 1000,
        contribution: 1000,
        performanceValue: 1000,
        cumulativeReturn: 0,
        monthlyReturn: 0,
      },
      {
        portfolioValue: 1600,
        invested: 1100,
        contribution: 100,
        performanceValue: 1500,
        cumulativeReturn: 0.5,
        monthlyReturn: 0.5,
      },
      {
        portfolioValue: 1425,
        invested: 1200,
        contribution: 100,
        performanceValue: 1242.1875,
        cumulativeReturn: 0.2421875,
        monthlyReturn: -0.171875,
      },
    ]
    expect(result).toHaveLength(expected.length)
    expected.forEach((point, i) => {
      for (const key of Object.keys(point) as (keyof typeof point)[]) {
        expect(result[i][key]).toBeCloseTo(point[key], 9)
      }
    })
  })

  const longAssets = [
    { symbol: 'A', weight: 0.6 },
    { symbol: 'B', weight: 0.3 },
    { symbol: 'C', weight: 0.1 },
  ]
  const longPriceMap = buildMonthlyPriceMap(
    Array.from({ length: 24 }, (_, i) => {
      const yearMonth = `${2024 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`
      return longAssets.map((asset, k) =>
        row(yearMonth, asset.symbol, 100 * (1 + 0.03 * Math.sin(i + k))),
      )
    }).flat(),
  )

  it.each([
    { name: '2종목·3개월', priceMap, assets },
    { name: '3종목·24개월', priceMap: longPriceMap, assets: longAssets },
  ])('D3 $name: 매월 리밸런싱 성과는 일시불과 같다', (scenario) => {
    const initialAmount = 1000
    const options = {
      priceMap: scenario.priceMap,
      assets: scenario.assets,
      initialAmount,
      rebalanceFrequency: RebalanceFrequency.MONTHLY,
    }
    const lumpSum = simulateMonthlyPortfolio(options)
    const recurring = simulateMonthlyPortfolio({
      ...options,
      monthlyContribution: 500,
    })
    expect(recurring).toHaveLength(lumpSum.length)
    recurring.forEach((point, i) => {
      expect(point.performanceValue).toBeDefined()
      expect(
        Math.abs(
          (point.performanceValue ?? NaN) / initialAmount -
            lumpSum[i].portfolioValue / initialAmount,
        ),
      ).toBeLessThanOrEqual(1e-12)
    })
  })

  it.each([-1, NaN])('D4 적립액 %s이면 빈 배열', (monthlyContribution) => {
    expect(
      simulateMonthlyPortfolio({
        priceMap,
        assets,
        initialAmount: 1000,
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
        monthlyContribution,
      }),
    ).toEqual([])
  })
})

describe('assetMonthlyReturns', () => {
  it('이어지는 달끼리의 수익률', () => {
    const map = buildMonthlyPriceMap([
      row('2024-01', 'A', 100),
      row('2024-02', 'A', 110),
      row('2024-03', 'A', 99),
    ])
    const r = assetMonthlyReturns(map, 'A')
    expect(r).toHaveLength(2)
    expect(r[0]).toBeCloseTo(0.1)
    expect(r[1]).toBeCloseTo(-0.1)
  })
})
