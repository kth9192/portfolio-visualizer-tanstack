import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import {
  alignReturns,
  correlation,
  dividendIncome,
  drawdownSeries,
  lookThrough,
  marketSensitivity,
  maxDrawdown,
  monthlyReturnRows,
  rollingStats,
  toMonthlyReturns,
  yearlyReturns,
} from './analysis'

const points = (entries: [string, number][]) =>
  entries.map(
    ([yearMonth, portfolioValue]) =>
      ({ yearMonth, portfolioValue }) as PortfolioSimulationMonthData,
  )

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
    expect(
      maxDrawdown(
        points([
          ['2020-01', 100],
          ['2020-02', 80],
        ]),
      )?.recoveryMonth,
    ).toBeNull()
    expect(
      maxDrawdown(
        points([
          ['2020-01', 100],
          ['2020-02', 120],
        ]),
      ),
    ).toBeNull()
  })
})

describe('lookThrough', () => {
  const assets = [
    { symbol: 'VTI', weight: 0.5 },
    { symbol: 'QQQ', weight: 0.3 },
    { symbol: 'BND', weight: 0.2 },
  ]
  const sectors = [
    { symbol: 'VTI', sector: 'technology', weight: 0.4 },
    { symbol: 'VTI', sector: 'healthcare', weight: 0.6 },
    { symbol: 'QQQ', sector: 'technology', weight: 1 },
    // 포트폴리오에 없는 ETF는 무시한다
    { symbol: 'VOO', sector: 'energy', weight: 1 },
  ]
  const holdings = [
    { symbol: 'VTI', name: 'NVIDIA Corp', weight: 0.1 },
    { symbol: 'QQQ', name: 'NVIDIA Corp', weight: 0.2 },
    { symbol: 'QQQ', name: 'Apple Inc', weight: 0.05 },
  ]

  it('ETF 비중을 곱해 섹터를 합산하고 한국어로 쓴다(큰 순서)', () => {
    const result = lookThrough(assets, sectors, holdings)
    expect(result?.sectors).toEqual([
      { sector: '기술', weight: expect.closeTo(0.5) },
      { sector: '헬스케어', weight: expect.closeTo(0.3) },
    ])
  })

  it('같은 종목은 여러 ETF에서 합산하고 출처를 모은다', () => {
    const result = lookThrough(assets, sectors, holdings)
    expect(result?.holdings[0]).toEqual({
      name: 'NVIDIA Corp',
      weight: expect.closeTo(0.11),
      sources: ['VTI', 'QQQ'],
    })
    expect(result?.holdings[1]).toEqual({
      name: 'Apple Inc',
      weight: expect.closeTo(0.015),
      sources: ['QQQ'],
    })
  })

  it('섹터 자료가 없는 종목과 비중 합을 따로 둔다', () => {
    expect(lookThrough(assets, sectors, holdings)?.uncovered).toEqual({
      symbols: ['BND'],
      weight: expect.closeTo(0.2),
    })
  })

  it('보유 종목은 상위 maxHoldings개까지, 자료가 전혀 없으면 null', () => {
    expect(lookThrough(assets, sectors, holdings, 1)?.holdings).toHaveLength(1)
    expect(
      lookThrough([{ symbol: 'BND', weight: 1 }], sectors, holdings),
    ).toBeNull()
  })
})

describe('drawdownSeries', () => {
  it('그때까지의 고점 대비 하락률을 낸다', () => {
    const result = drawdownSeries([100, 110, 99, 121])
    expect(result[0]).toBe(0)
    expect(result[1]).toBe(0)
    expect(result[2]).toBeCloseTo(-0.1)
    expect(result[3]).toBe(0)
  })

  it('값이 하나면 0 하나', () => {
    expect(drawdownSeries([100])).toEqual([0])
  })
})

describe('monthlyReturnRows', () => {
  const monthly = (entries: [string, number, number][]) =>
    entries.map(
      ([yearMonth, portfolioValue, monthlyReturn]) =>
        ({
          yearMonth,
          portfolioValue,
          monthlyReturn,
        }) as PortfolioSimulationMonthData,
    )

  it('첫 달(매수 달)은 비우고 최근 연도를 위에 둔다', () => {
    const rows = monthlyReturnRows(
      monthly([
        ['2023-11', 100, 0],
        ['2023-12', 110, 0.1],
        ['2024-01', 99, -0.1],
      ]),
    )
    expect(rows.map((row) => row.year)).toEqual(['2024', '2023'])
    expect(rows[1].months[10]).toBeNull()
    expect(rows[1].months[11]).toBe(0.1)
    expect(rows[1].annual).toMatchObject({ months: 1 })
    expect(rows[0].months[0]).toBe(-0.1)
    expect(rows[0].months[1]).toBeNull()
  })

  it('빈 입력은 빈 표', () => {
    expect(monthlyReturnRows([])).toEqual([])
  })
})

describe('rollingStats', () => {
  it('창이 찬 달부터 연환산 수익률과 변동성을 낸다', () => {
    // 매달 1%씩 오르면 12개월 수익률 1.01^12-1, 변동성 0
    const values = Array.from({ length: 14 }, (_, i) => 100 * 1.01 ** i)
    const rolling = rollingStats(values, 12)
    expect(rolling.map((point) => point.index)).toEqual([12, 13])
    expect(rolling[0].return).toBeCloseTo(1.01 ** 12 - 1, 10)
    expect(rolling[0].volatility).toBeCloseTo(0, 10)
  })

  it('36개월 창은 3년으로 나눠 연환산한다', () => {
    const values = Array.from({ length: 37 }, (_, i) =>
      i === 36 ? 133.1 : 100,
    )
    expect(rollingStats(values, 36)[0].return).toBeCloseTo(0.1, 10)
  })

  it('값이 창보다 적으면 비어 있다', () => {
    expect(rollingStats([1, 2, 3], 12)).toEqual([])
  })
})

describe('dividendIncome', () => {
  const point = (
    yearMonth: string,
    portfolioValue: number,
    holdingValues: Record<string, number>,
  ) =>
    ({
      yearMonth,
      portfolioValue,
      holdingValues,
    }) as PortfolioSimulationMonthData
  const row = (symbol: string, ym: string, close: number, dividend = 0) => ({
    symbol,
    year_month: ym,
    close,
    dividend,
  })

  it('전달 보유 금액 × 주당 배당 ÷ 전달 종가를 더하고, 첫 달은 세지 않는다', () => {
    const sims = [
      point('2023-12', 1000, { A: 600, B: 400 }),
      point('2024-01', 1000, { A: 600, B: 400 }),
      point('2024-02', 1100, { A: 700, B: 400 }),
    ]
    const rows = [
      row('A', '2023-12', 100, 5), // 매수 달 배당은 세지 않는다
      row('B', '2023-12', 50),
      row('A', '2024-01', 100, 1), // 600 × 1/100 = 6
      row('B', '2024-01', 40, 0.5), // 400 × 0.5/50 = 4
      row('A', '2024-02', 100),
      row('B', '2024-02', 40, 0.4), // 400 × 0.4/40 = 4
    ]
    expect(dividendIncome(sims, rows)).toEqual({
      years: [{ year: '2024', amount: 14, yield: 0.014, months: 2 }],
      trailing: null,
    })
  })

  it('연도별 기준 가치는 직전 해 마지막 달 가치, 최근 12개월은 마지막 달 가치로 나눈다', () => {
    const months = [
      '2023-12',
      ...Array.from(
        { length: 12 },
        (_, i) => `2024-${String(i + 1).padStart(2, '0')}`,
      ),
      '2025-01',
    ]
    const sims = months.map((ym, i) =>
      point(ym, i < 13 ? 1000 : 2000, { A: 1000 }),
    )
    // 매달 주당 1, 종가 100 → 달마다 1000 × 1/100 = 10
    const rows = months.map((ym) => row('A', ym, 100, 1))
    const result = dividendIncome(sims, rows)
    expect(result.years).toEqual([
      { year: '2024', amount: 120, yield: 0.12, months: 12 },
      // 2025 기준 가치는 2024-12 가치 1000
      { year: '2025', amount: 10, yield: 0.01, months: 1 },
    ])
    // 마지막 12개월(2024-02~2025-01) 120 ÷ 마지막 가치 2000
    expect(result.trailing).toEqual({ amount: 120, yield: 0.06 })
  })

  it('보유 금액이 없으면 0', () => {
    const sims = [point('2024-01', 1000, {}), point('2024-02', 1000, {})]
    expect(dividendIncome(sims, []).years).toEqual([
      { year: '2024', amount: 0, yield: 0, months: 1 },
    ])
  })
})

describe('toMonthlyReturns / alignReturns', () => {
  it('첫 달은 기준이라 빠지고, 두 계열에 모두 있는 달만 맞춘다', () => {
    const a = toMonthlyReturns([
      { yearMonth: '2024-01', value: 100 },
      { yearMonth: '2024-02', value: 110 },
      { yearMonth: '2024-03', value: 99 },
    ])
    expect([...a.keys()]).toEqual(['2024-02', '2024-03'])
    expect(a.get('2024-02')).toBeCloseTo(0.1, 12)
    expect(a.get('2024-03')).toBeCloseTo(-0.1, 12)
    const b = new Map([
      ['2024-03', 0.05],
      ['2024-04', 0.01],
    ])
    const [xs, ys] = alignReturns(a, b)
    expect(xs).toHaveLength(1)
    expect(xs[0]).toBeCloseTo(-0.1, 12)
    expect(ys).toEqual([0.05])
  })
})

describe('correlation', () => {
  it('같은 방향이면 1, 반대면 -1, 변하지 않으면 null', () => {
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12)
    expect(correlation([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1, 12)
    expect(correlation([1, 2, 3], [5, 5, 5])).toBeNull()
    expect(correlation([1, 2], [1, 2])).toBeNull()
  })
})

describe('marketSensitivity', () => {
  const months = Array.from(
    { length: 24 },
    (_, i) =>
      `${2023 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`,
  )
  const market = new Map(months.map((m, i) => [m, ((i * 7) % 11) / 100 - 0.05]))

  it('포트폴리오 = 1.5 × 시장 + 월 0.2%면 β 1.5, α 2.4%, R² 1', () => {
    const portfolio = new Map([...market].map(([m, r]) => [m, 1.5 * r + 0.002]))
    const result = marketSensitivity(portfolio, market)
    expect(result?.beta).toBeCloseTo(1.5, 10)
    expect(result?.alpha).toBeCloseTo(0.024, 10)
    expect(result?.r2).toBeCloseTo(1, 10)
    expect(result?.months).toBe(24)
  })

  it('같은 달이 12개월 미만이면 null', () => {
    const short = new Map([...market].slice(0, 11))
    expect(marketSensitivity(short, market)).toBeNull()
  })
})

describe('입금 효과를 뺀 성과', () => {
  const data = points([
    ['2023-11', 100],
    ['2023-12', 200],
    ['2024-01', 300],
    ['2024-02', 400],
    ['2024-03', 500],
  ]).map((point, index) => ({
    ...point,
    performanceValue: [100, 120, 90, 110, 132][index],
  }))

  it('연도별 수익률의 시작·직전 연말 기준을 performanceValue로 계산한다', () => {
    expect(yearlyReturns(data)).toEqual([
      { year: '2023', return: expect.closeTo(0.2), months: 1 },
      { year: '2024', return: expect.closeTo(0.1), months: 3 },
    ])
  })

  it('평가액이 올라도 성과가 내린 달의 낙폭과 회복을 찾는다', () => {
    expect(maxDrawdown(data)).toEqual({
      depth: expect.closeTo(-0.25),
      peakMonth: '2023-12',
      troughMonth: '2024-01',
      recoveryMonth: '2024-03',
    })
    expect(maxDrawdown(data.slice(0, 4))?.recoveryMonth).toBeNull()
  })
})
