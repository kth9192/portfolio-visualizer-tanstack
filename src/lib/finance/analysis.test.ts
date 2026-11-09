import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import {
  drawdownSeries,
  lookThrough,
  maxDrawdown,
  monthlyReturnRows,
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
