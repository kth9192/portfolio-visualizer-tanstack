import { prisma } from '#/lib/prisma'
import { analyzePortfolioStream } from '#/lib/ai/portfolioAgent'
import { GEMINI_MODEL } from '#/lib/ai/gemini'
import { PortfolioService } from './portfolioService.server'

export interface SavedAnalysis {
  content: string
  model: string
  updatedAt: Date
}

// 포트폴리오별 AI 분석. 소유자 확인은 PortfolioService.getPortfolioById(세션 사용자의 것만 돌려준다)에 맡긴다
export class AiAnalysisService {
  private portfolios = new PortfolioService()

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

    const chunks = analyzePortfolioStream(portfolio)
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
}
