import { describe, expect, it } from 'vitest'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { lookThrough, maxDrawdown, summarizeBenchmarks, yearlyReturns } from './analysisContext'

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
    expect(result?.holdings[1]).toEqual({ name: 'Apple Inc', weight: expect.closeTo(0.015), sources: ['QQQ'] })
  })

  it('섹터 자료가 없는 종목과 비중 합을 따로 둔다', () => {
    expect(lookThrough(assets, sectors, holdings)?.uncovered).toEqual({
      symbols: ['BND'],
      weight: expect.closeTo(0.2),
    })
  })

  it('보유 종목은 상위 maxHoldings개까지, 자료가 전혀 없으면 null', () => {
    expect(lookThrough(assets, sectors, holdings, 1)?.holdings).toHaveLength(1)
    expect(lookThrough([{ symbol: 'BND', weight: 1 }], sectors, holdings)).toBeNull()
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
