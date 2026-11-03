import { describe, expect, it } from 'vitest'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { buildAnalysisPrompt } from './portfolioAgent'

const portfolio = {
  id: 'p1',
  name: '3펀드 포트폴리오',
  assets: [
    { id: 'a1', symbol: 'VTI', weight: 0.6 },
    { id: 'a2', symbol: 'BND', weight: 0.125 },
  ],
  setting: {
    // DB 날짜는 UTC 자정이다
    startDate: new Date('2011-01-01T00:00:00Z'),
    endDate: new Date('2026-10-01T00:00:00Z'),
    rebalanceFrequency: RebalanceFrequency.QUARTERLY,
  },
  metrics: {
    totalReturn: 371.37,
    cagr: 0.1035,
    mdd: -0.243,
    volatility: 0.1285,
    sharpRatio: 0.8051,
    finalAmount: 47136.96,
  },
} as unknown as PortfolioDTO

describe('buildAnalysisPrompt', () => {
  const prompt = buildAnalysisPrompt(portfolio)

  it('비중(0~1)을 퍼센트로 쓴다', () => {
    expect(prompt).toContain('- VTI (60%)')
    expect(prompt).toContain('- BND (12.5%)')
  })

  it('기간은 yyyy.MM, 리밸런싱은 한국어', () => {
    expect(prompt).toContain('2011.01 ~ 2026.10')
    expect(prompt).toContain('리밸런싱: 분기별')
  })

  it('지표 단위를 맞춘다', () => {
    expect(prompt).toContain('CAGR(연평균 수익률): 10.35%')
    expect(prompt).toContain('MDD(최대 낙폭): -24.30%')
    expect(prompt).toContain('샤프 비율: 0.81')
    expect(prompt).toContain('총 수익률: 371.37%')
  })
})
