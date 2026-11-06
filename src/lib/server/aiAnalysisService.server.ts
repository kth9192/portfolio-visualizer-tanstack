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
    return row ? { content: row.content, model: row.model, updatedAt: row.updated_at } : null
  }

  // 글을 조각으로 흘려보내고, 끝까지 받으면 저장한다(다시 분석하면 덮어쓴다). 중간에 실패하면 저장하지 않는다
  async streamAnalysis(portfolioId: string): Promise<ReadableStream<string>> {
    const portfolio = await this.portfolios.getPortfolioById(portfolioId)
    if (!portfolio) throw new Error('포트폴리오를 찾을 수 없습니다')

    const chunks = analyzePortfolioStream(portfolio, await this.buildContext(portfolio))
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
            await prisma.portfolio_ai_analyses.upsert({
              where: { portfolio_id: portfolio.id },
              create: { portfolio_id: portfolio.id, content, model: GEMINI_MODEL },
              update: { content, model: GEMINI_MODEL, updated_at: new Date() },
            })
          }
          controller.close()
        } catch (error) {
          console.error('ai analysis stream error', error)
          controller.error(error)
        }
      },
      async cancel() {
        await chunks.return(undefined)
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
