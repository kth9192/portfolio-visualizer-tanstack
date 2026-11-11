import { describe, expect, it } from 'vitest'
import { buildEtfFacts, buildEtfMetricTexts } from './etfDetailModel'

const point = (yearMonth: string, cumulativeReturn: number) => ({
  yearMonth,
  cumulativeReturn,
  cumulativeReturnsPercent: cumulativeReturn * 100,
  portfolioValue: 10_000 * (1 + cumulativeReturn),
  monthlyReturn: 0,
})

describe('buildEtfMetricTexts', () => {
  it('두 달 미만이면 null', () => {
    expect(buildEtfMetricTexts([])).toBeNull()
    expect(buildEtfMetricTexts([point('2024-01', 0)])).toBeNull()
  })

  it('누적 수익률·최종 금액·MDD를 백테스트와 같은 표기로 만든다', () => {
    const texts = buildEtfMetricTexts([
      point('2024-01', 0),
      point('2024-02', 0.1),
      point('2024-03', -0.01),
      point('2024-04', 0.21),
    ])
    expect(texts).toMatchObject({
      totalReturn: '+21.00%',
      finalAmount: '$12,100.00',
      initialAmount: '$10,000.00',
      // 1.1 → 0.99: -10%
      mdd: '-10.00%',
    })
  })
})

describe('buildEtfFacts', () => {
  it('값이 없는 항목은 빼고 날짜는 점으로 잇는다', () => {
    expect(
      buildEtfFacts({
        symbol: 'VTI',
        longName: null,
        category: 'Large Blend',
        fundFamily: null,
        totalAssets: 2_314_518_921_216,
        inceptionDate: '2001-05-24',
      }),
    ).toEqual([
      { label: '분류', value: 'Large Blend' },
      { label: '총자산', value: '$2.31T' },
      { label: '상장일', value: '2001.05.24' },
    ])
  })
})
