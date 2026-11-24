import { FinishReason } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { analyzePortfolioStream, askFollowupStream } from './portfolioAgent'
import type { AnalysisContext } from './analysisContext'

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

const context: AnalysisContext = { contribution: null, assets: [], yearlyReturns: [], drawdown: null, benchmarks: [], lookThrough: null, riskRatios: { sortino: null, calmar: null } }

const collect = async () => {
  let text = ''
  for await (const part of analyzePortfolioStream(portfolio, context)) text += part
  return text
}

// 첫 호출이 도구를 부르고(이름은 인자), 두 번째 호출이 글로 답한다
const toolCallThenText = (name: string | undefined) => {
  generateContentStream.mockResolvedValueOnce(
    (async function* () {
      yield { candidates: [{ content: { parts: [{ functionCall: { name, args: {} } }] }, finishReason: FinishReason.STOP }] }
    })(),
  )
  generateContentStream.mockResolvedValueOnce(chunks(FinishReason.STOP))
}

const askFollowup = async () => {
  const tools = { etfs: [], runBacktest: vi.fn(async () => ({ ok: true })), beforeSecondCall: vi.fn(async () => {}) }
  let text = ''
  for await (const part of askFollowupStream(portfolio, context, '분석', [], '질문', tools)) text += part
  return { text, tools }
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

// 두 번째 Gemini 호출은 도구 이름과 상관없이 하루 상한을 한 번 더 센다(2026-11-24 보안 감사)
describe('askFollowupStream 두 번째 호출', () => {
  it.each([
    ['run_backtest', 1],
    ['other_tool', 0],
    [undefined, 0],
  ])('첫 호출 이름이 %s여도 두 번째 호출 전에 한 번 센다', async (name, backtests) => {
    generateContentStream.mockClear()
    toolCallThenText(name)
    const { text, tools } = await askFollowup()
    expect(text).toBe('앞부분뒷부분')
    expect(generateContentStream).toHaveBeenCalledTimes(2)
    expect(tools.beforeSecondCall).toHaveBeenCalledTimes(1)
    expect(tools.runBacktest).toHaveBeenCalledTimes(backtests)
  })

  it('세는 데 실패하면 계산도 두 번째 호출도 하지 않는다', async () => {
    generateContentStream.mockClear()
    toolCallThenText('run_backtest')
    const tools = { etfs: [], runBacktest: vi.fn(async () => ({ ok: true })), beforeSecondCall: vi.fn(async () => { throw new Error('상한') }) }
    const drain = async () => { for await (const _ of askFollowupStream(portfolio, context, '분석', [], '질문', tools)) void _ }
    await expect(drain()).rejects.toThrow('상한')
    expect(tools.runBacktest).not.toHaveBeenCalled()
    expect(generateContentStream).toHaveBeenCalledTimes(1)
  })
})
