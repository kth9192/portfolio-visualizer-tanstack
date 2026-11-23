import { FinishReason } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { analyzePortfolioStream } from './portfolioAgent'

const generateContentStream = vi.fn()
vi.mock('./gemini', () => ({
  GEMINI_MODEL: 'test-model',
  getGeminiClient: () => ({ models: { generateContentStream } }),
}))

const portfolio = {
  assets: [{ symbol: 'VTI', weight: 1 }],
  setting: {
    startDate: new Date('2011-01-01T00:00:00Z'),
    endDate: new Date('2020-12-01T00:00:00Z'),
    rebalanceFrequency: RebalanceFrequency.ANNUALLY,
  },
  metrics: { cagr: 0.1, mdd: -0.2, volatility: 0.15, sharpRatio: 0.5, totalReturn: 100, finalAmount: 20000 },
} as unknown as PortfolioDTO

const chunks = (finishReason?: FinishReason) =>
  (async function* () {
    yield { text: '앞부분', candidates: [{}] }
    yield { text: '뒷부분', candidates: [{ finishReason }] }
  })()

const collect = async () => {
  let text = ''
  for await (const part of analyzePortfolioStream(portfolio, { contribution: null, assets: [], yearlyReturns: [], drawdown: null, benchmarks: [], lookThrough: null, riskRatios: { sortino: null, calmar: null } })) text += part
  return text
}

describe('analyzePortfolioStream', () => {
  it('끝까지 생성되면 글을 모두 내보낸다', async () => {
    generateContentStream.mockResolvedValueOnce(chunks(FinishReason.STOP))
    await expect(collect()).resolves.toBe('앞부분뒷부분')
  })

  it('토큰 한도로 끊기면 실패한다(저장하지 않게)', async () => {
    generateContentStream.mockResolvedValueOnce(chunks(FinishReason.MAX_TOKENS))
    await expect(collect()).rejects.toThrow('MAX_TOKENS')
  })
})
