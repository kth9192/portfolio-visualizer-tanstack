import { describe, expect, it } from 'vitest'
import { portfolioAssetsSchema, portfolioSaveSchema } from './portfolio'
import { RebalanceFrequency } from '../enum/rebalanceFrequency'

const assets = (weights: number[]) =>
  weights.map((weight, index) => ({
    symbol: `ETF${index}`,
    weight,
    shares: 0,
  }))

describe('ETF 비중 검증', () => {
  it.each([
    [-0.2, 1.2],
    [1.2, -0.2],
    [1.01, -0.01],
  ])('합계가 100%%여도 범위를 벗어난 비중 %j를 거부한다', (...weights) => {
    const result = portfolioAssetsSchema.safeParse(assets(weights))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        '개별 ETF 비중은 0% 이상 100% 이하여야 합니다',
      )
    }
  })

  it.each([[0, 1], [1], [0.6, 0.3, 0.1], [0.125, 0.875]])(
    '범위와 합계가 유효한 비중 %j를 허용한다',
    (...weights) => {
      expect(portfolioAssetsSchema.safeParse(assets(weights)).success).toBe(true)
    },
  )

  it('각 비중이 범위 안이어도 합계가 100%가 아니면 거부한다', () => {
    expect(portfolioAssetsSchema.safeParse(assets([0.6, 0.3])).success).toBe(false)
    expect(portfolioAssetsSchema.safeParse([]).success).toBe(false)
  })

  it('작성 폼도 공통 비중 검증 오류를 표시한다', () => {
    const result = portfolioSaveSchema.safeParse({
      name: '비중 검증',
      initialAmount: 10000,
      monthlyContribution: 0,
      assets: assets([1.2, -0.2]),
      setting: {
        startDate: new Date(2025, 0, 1),
        endDate: new Date(2026, 0, 1),
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      },
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['assets'])
    }
  })
})
