import { describe, expect, it } from 'vitest'
import { savedMetricsDisplay } from './portfolioDetailModel'

describe('savedMetricsDisplay', () => {
  it('D1 비율을 퍼센트로(×100), 샤프는 소수 둘째 자리', () => {
    expect(
      savedMetricsDisplay({
        cagr: 0.1395,
        mdd: -0.0561,
        volatility: 0.1137,
        sharpRatio: 1.2284,
      }),
    ).toEqual({
      notComputed: false,
      cagrText: '+13.95%',
      cagrDirection: 'up',
      mddText: '-5.61%',
      sharpeText: '1.23',
    })
  })

  it('D2 하락 CAGR', () => {
    const d = savedMetricsDisplay({
      cagr: -0.05,
      mdd: -0.2,
      volatility: 0.15,
      sharpRatio: -0.333,
    })
    expect([d.cagrText, d.cagrDirection, d.sharpeText]).toEqual([
      '-5.00%',
      'down',
      '-0.33',
    ])
  })

  it('D3 이전 저장분(모두 0)은 계산 안 됨으로 표시', () => {
    expect(
      savedMetricsDisplay({ cagr: 0, mdd: 0, volatility: 0, sharpRatio: 0 }),
    ).toMatchObject({
      notComputed: true,
      cagrText: '-',
      mddText: '-',
      sharpeText: '-',
    })
  })

  it('D4 하락 없는 MDD(0)는 0.00%', () => {
    expect(
      savedMetricsDisplay({
        cagr: 0.1,
        mdd: 0,
        volatility: 0.05,
        sharpRatio: 2,
      }).mddText,
    ).toBe('0.00%')
  })
})
