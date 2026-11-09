import { prisma } from '#/lib/prisma'
import { analyzePortfolioStream } from '#/lib/ai/portfolioAgent'
import { GEMINI_MODEL } from '#/lib/ai/gemini'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import type { AnalysisContext } from '#/lib/ai/analysisContext'
import { lookThrough, maxDrawdown, summarizeBenchmarks, yearlyReturns } from '#/lib/ai/analysisContext'
import { buildMonthlyPriceMap, simulateMonthlyPortfolio } from '#/lib/finance/simulation'
import { calculateRiskRatios } from '#/lib/finance/metrics'
import { BenchmarkService } from './benchmarkService.server'
import { EtfService } from './etfService.server'
import { PortfolioService } from './portfolioService.server'

// 상세 차트의 기본 벤치마크와 같다(src/lib/server/functions/benchmark.ts)
const BENCHMARK_SYMBOLS = ['VTI', 'QQQ']

// 서버가 스트림 도중 죽어 비워진 채 남은 자리를 다시 잡을 수 있게 되는 시간.
// 실측 분석은 출력 약 500토큰이라 이보다 훨씬 짧게 끝난다(portfolioAgent.ts)
const STALE_SLOT_MS = 5 * 60 * 1000

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'

// 분석할 자리를 잡고 그 행 id를 돌려준다. 이미 분석이 있거나 다른 요청이 분석 중이면 null.
// 저장·반환은 이 id로만 한다 — 도중에 포트폴리오를 수정해 다른 요청이 새 자리를 잡아도 섞이지 않는다
export async function claimSlot(portfolioId: string): Promise<string | null> {
  const now = new Date()
  try {
    const row = await prisma.portfolio_ai_analyses.create({
      data: { portfolio_id: portfolioId, content: '', model: GEMINI_MODEL, updated_at: now },
      select: { id: true },
    })
    return row.id
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
  }
  // 조건부 UPDATE라 동시에 와도 한 요청만 count 1을 받는다
  const { count } = await prisma.portfolio_ai_analyses.updateMany({
    where: {
      portfolio_id: portfolioId,
      content: '',
      updated_at: { lt: new Date(now.getTime() - STALE_SLOT_MS) },
    },
    data: { updated_at: now },
  })
  if (count !== 1) return null
  const row = await prisma.portfolio_ai_analyses.findUnique({
    where: { portfolio_id: portfolioId },
    select: { id: true },
  })
  return row?.id ?? null
}

// 글을 채운다. 그사이 포트폴리오를 수정해 자리가 지워졌으면 저장하지 않는다(예전 지표로 쓴 글이다)
export async function fillSlot(slotId: string, content: string): Promise<void> {
  await prisma.portfolio_ai_analyses.updateMany({
    where: { id: slotId, content: '' },
    data: { content, model: GEMINI_MODEL, updated_at: new Date() },
  })
}

// 비어 있는 자리만 지운다(저장이 끝난 분석은 건드리지 않는다)
export async function releaseSlot(slotId: string): Promise<void> {
  await prisma.portfolio_ai_analyses.deleteMany({ where: { id: slotId, content: '' } })
}

export interface SavedAnalysis {
  content: string
  model: string
  updatedAt: Date
}

// 포트폴리오별 AI 분석. 소유자 확인은 PortfolioService.getPortfolioById(세션 사용자의 것만 돌려준다)에 맡긴다
export class AiAnalysisService {
  private portfolios = new PortfolioService()
  private etfs = new EtfService()
  private benchmarks = new BenchmarkService()

  async getAnalysis(portfolioId: string): Promise<SavedAnalysis | null> {
    const portfolio = await this.portfolios.getPortfolioById(portfolioId)
    if (!portfolio) return null
    const row = await prisma.portfolio_ai_analyses.findUnique({
      where: { portfolio_id: portfolio.id },
    })
    // 빈 글은 분석 중인 자리다
    return row?.content ? { content: row.content, model: row.model, updatedAt: row.updated_at } : null
  }

  // 포트폴리오당 분석은 한 번이다. 수정하면 분석이 지워지므로(PortfolioService) 그때 다시 할 수 있다.
  // 시작할 때 빈 행으로 자리를 잡아 동시 요청도 하나만 통과시킨다.
  // 끝까지 받으면 그 행에 글을 채우고, 중간에 실패·취소하면 자리를 돌려준다(끊긴 글은 저장하지 않는다)
  async streamAnalysis(portfolioId: string): Promise<ReadableStream<string>> {
    const portfolio = await this.portfolios.getPortfolioById(portfolioId)
    if (!portfolio) throw new Error('포트폴리오를 찾을 수 없습니다')
    const slotId = await claimSlot(portfolio.id)
    if (!slotId) throw new Error('이미 분석했거나 분석 중인 포트폴리오입니다')

    let chunks: AsyncGenerator<string>
    try {
      chunks = analyzePortfolioStream(portfolio, await this.buildContext(portfolio))
    } catch (error) {
      await releaseSlot(slotId)
      throw error
    }
    let content = ''

    return new ReadableStream<string>({
      async pull(controller) {
        try {
          const { value, done } = await chunks.next()
          if (!done) {
            content += value
            controller.enqueue(value)
            return
          }
          if (content.trim()) {
            await fillSlot(slotId, content)
          } else {
            await releaseSlot(slotId)
          }
          controller.close()
        } catch (error) {
          console.error('ai analysis stream error', error)
          await releaseSlot(slotId).catch(() => {})
          controller.error(error)
        }
      },
      async cancel() {
        await chunks.return(undefined)
        await releaseSlot(slotId)
      },
    })
  }

  // 프롬프트 보조 자료. 월별 시뮬레이션은 상세 화면과 같은 함수로 다시 돌린다
  private async buildContext(portfolio: PortfolioDTO): Promise<AnalysisContext> {
    const symbols = portfolio.assets.map((asset) => asset.symbol)
    const { startDate, endDate, rebalanceFrequency } = portfolio.setting
    const [prices, benchmarks, infos, sectors, holdings] = await Promise.all([
      this.etfs.getEtfHistoryMonth(symbols, startDate, endDate),
      this.benchmarks.getBenchmarkForPeriod(BENCHMARK_SYMBOLS, startDate, endDate),
      prisma.etf_infos.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, long_name: true, short_name: true, category: true },
      }),
      prisma.etf_sector_weights.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, sector: true, weight: true },
      }),
      prisma.etf_holdings.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, name: true, weight: true },
      }),
    ])
    const points = simulateMonthlyPortfolio({
      priceMap: buildMonthlyPriceMap(prices),
      assets: portfolio.assets,
      initialAmount: portfolio.initialAmount,
      rebalanceFrequency,
    })
    return {
      assets: infos.map((info) => ({
        symbol: info.symbol,
        name: info.long_name ?? info.short_name,
        category: info.category,
      })),
      yearlyReturns: yearlyReturns(points),
      drawdown: maxDrawdown(points),
      benchmarks: summarizeBenchmarks(benchmarks, points),
      riskRatios: calculateRiskRatios(points.map((point) => point.portfolioValue)),
      lookThrough: lookThrough(
        portfolio.assets,
        sectors.map((row) => ({ ...row, weight: Number(row.weight) })),
        holdings.map((row) => ({ ...row, weight: Number(row.weight) })),
      ),
    }
  }
}
