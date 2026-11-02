import { describe, expect, it } from 'vitest'
import { annualizedReturnAndRisk, calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'
import { twColor } from '#/lib/resource'
import {
  PORTFOLIO_BUBBLE_LABEL,
  buildAxisRange,
  buildBubblePoints,
  bubbleTooltipHtml,
  contrastRatio,
} from './riskBubbleModel'

describe('buildAxisRange', () => {
  it('최대 × 1.25를 5%p 배수로 올리고 눈금 수를 맞춘다', () => {
    expect(buildAxisRange([3, 14.7], false)).toEqual({ min: 0, max: 20, tickAmount: 4 })
    expect(buildAxisRange([19.9], false)).toEqual({ min: 0, max: 25, tickAmount: 5 })
    expect(buildAxisRange([0], false)).toEqual({ min: 0, max: 5, tickAmount: 1 })
  })

  it('음수가 있으면 아래로도 5%p 배수로 넓힌다', () => {
    expect(buildAxisRange([-3.2, 10], true)).toEqual({ min: -5, max: 15, tickAmount: 4 })
    expect(buildAxisRange([-3.2, 10], false).min).toBe(0)
  })

  it('40%를 넘으면 10%p 단위', () => {
    expect(buildAxisRange([45], false)).toEqual({ min: 0, max: 60, tickAmount: 6 })
  })
})

describe('buildBubblePoints', () => {
  const assets = [
    { symbol: 'BND', weight: 0.1, annualizedReturn: 2, annualizedRisk: 5 },
    { symbol: 'VTI', weight: 0.6, annualizedReturn: 13.9, annualizedRisk: 14.75 },
  ]

  it('비중 큰 순, sky 계열은 내 포트폴리오에만', () => {
    const points = buildBubblePoints(assets, { cagr: 0.1035, volatility: 0.12 })
    expect(points.map((p) => p.label)).toEqual(['VTI', 'BND', PORTFOLIO_BUBBLE_LABEL])
    expect(points[0].color).toBe(twColor('orange-600'))
    expect(points[2]).toMatchObject({ color: twColor('sky-700'), annualizedReturn: 10.35, isPortfolio: true })
    expect(points[2].annualizedRisk).toBeCloseTo(12)
  })

  it('저장 지표가 없으면 포트폴리오 점을 넣지 않는다', () => {
    expect(buildBubblePoints(assets, null).some((p) => p.isPortfolio)).toBe(false)
  })

  it('툴팁은 부호 있는 수익률과 비중을 보인다', () => {
    const html = bubbleTooltipHtml(buildBubblePoints(assets, null)[0])
    expect(html).toContain('비중 60%')
    expect(html).toContain('연환산 수익률 +13.90%')
    expect(html).toContain('변동성(연간) 14.75%')
  })
})

describe('버블 글자 대비', () => {
  it('종목 10개 색과 내 포트폴리오 모두 글자 대비 4.5:1 이상', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      symbol: `T${i}`,
      weight: (10 - i) / 55,
      annualizedReturn: i,
      annualizedRisk: i,
    }))
    for (const point of buildBubblePoints(many, { cagr: 0.1, volatility: 0.1 })) {
      expect(contrastRatio(point.color, point.labelColor), point.label).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('포트폴리오 점 정합성', () => {
  it('종목 1개 100%면 저장 지표 규칙과 종목 점 규칙이 같은 값을 낸다', () => {
    const monthly = [0.02, -0.01, 0.03, 0.015, -0.02, 0.01, 0.025]
    const growth = monthly.reduce<number[]>((acc, r) => [...acc, acc.at(-1)! * (1 + r)], [1])
    const saved = calculateMonthlyPortfolioMetrics(growth)
    const asset = annualizedReturnAndRisk(monthly)
    expect(saved.cagr * 100).toBeCloseTo(asset.annualizedReturn, 8)
    expect(saved.volatility * 100).toBeCloseTo(asset.annualizedRisk, 8)
  })
})
