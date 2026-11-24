import { prisma } from '#/lib/prisma'
import { analyzePortfolioStream, askFollowupStream } from '#/lib/ai/portfolioAgent'
import { GEMINI_MODEL } from '#/lib/ai/gemini'
import { AI_DAILY_LIMIT_REACHED, parseDailyLimit } from '#/lib/aiDailyLimit'
import type { Followup } from '#/lib/aiFollowup'
import { FOLLOWUP_LIMIT, FOLLOWUP_UNAVAILABLE, parseFollowups } from '#/lib/aiFollowup'
import type { PortfolioDTO, PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { FollowupBacktests } from '#/lib/altBacktest'
import {
  metricsFromValues,
  parseToolArgs,
  runAlternative,
  toToolResponse,
  validateAlternative,
} from '#/lib/altBacktest'
import { buildContributionSummary } from '#/lib/finance/contribution'
import type { AnalysisContext } from '#/lib/ai/analysisContext'
import { summarizeBenchmarks } from '#/lib/ai/analysisContext'
import { lookThrough, maxDrawdown, yearlyReturns } from '#/lib/finance/analysis'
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

// 오늘(태평양 시간 — Gemini 일일 할당량이 이 자정에 초기화된다) 시도 횟수를 1 올린다. 상한에 걸리면 false.
// 조건부 UPDATE는 충돌한 행에만 걸리므로 0은 여기서 막는다(오늘 행이 없으면 INSERT가 그대로 통과한다).
// 한 문장 UPSERT라 동시에 와도 상한을 넘지 않는다
export async function takeDailyQuota(limit: number): Promise<boolean> {
  if (limit <= 0) return false
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO ai_daily_usage (day, count, updated_at)
    VALUES ((now() AT TIME ZONE 'America/Los_Angeles')::date, 1, now())
    ON CONFLICT (day) DO UPDATE
      SET count = ai_daily_usage.count + 1, updated_at = now()
      WHERE ai_daily_usage.count < ${limit}
    RETURNING count`
  return rows.length === 1
}

interface ClaimedFollowup {
  analysisId: string
  startedAt: Date
  analysis: string
  history: Followup[]
}

// 질문할 자리(잠금)를 잡는다. 분석이 끝나 있고, 질문이 FOLLOWUP_LIMIT개 미만이고, 다른 질문에 답하는 중이 아니어야 한다.
// 한 문장 조건부 UPDATE라 동시에 와도 하나만 통과한다. 잠금은 STALE_SLOT_MS가 지나면 다시 잡을 수 있다(서버가 도중에 죽은 경우)
export async function claimFollowup(portfolioId: string): Promise<ClaimedFollowup | null> {
  const startedAt = new Date()
  const staleBefore = new Date(startedAt.getTime() - STALE_SLOT_MS)
  const rows = await prisma.$queryRaw<{ id: string; content: string; followups: unknown }[]>`
    UPDATE portfolio_ai_analyses
    SET followup_started_at = ${startedAt}
    WHERE portfolio_id = ${portfolioId}::uuid
      AND content <> ''
      AND jsonb_array_length(followups) < ${FOLLOWUP_LIMIT}
      AND (followup_started_at IS NULL OR followup_started_at < ${staleBefore})
    RETURNING id, content, followups`
  const row = rows.at(0)
  if (!row) return null
  return { analysisId: row.id, startedAt, analysis: row.content, history: parseFollowups(row.followups) }
}

// 답을 목록 끝에 붙이고 잠금을 푼다. 그사이 잠금이 바뀌었거나(다시 잡힘) 분석이 지워졌으면 붙이지 않는다
export async function appendFollowup(analysisId: string, startedAt: Date, item: Followup): Promise<void> {
  await prisma.$executeRaw`
    UPDATE portfolio_ai_analyses
    SET followups = followups || ${JSON.stringify([item])}::jsonb, followup_started_at = NULL
    WHERE id = ${analysisId}::uuid AND followup_started_at = ${startedAt}`
}

// 실패·취소한 질문의 잠금만 푼다(목록은 그대로 — 끊긴 답은 질문 수에 세지 않는다)
export async function releaseFollowup(analysisId: string, startedAt: Date): Promise<void> {
  await prisma.$executeRaw`
    UPDATE portfolio_ai_analyses
    SET followup_started_at = NULL
    WHERE id = ${analysisId}::uuid AND followup_started_at = ${startedAt}`
}

export interface SavedAnalysis {
  content: string
  model: string
  updatedAt: Date
  followups: Followup[]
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
    return row?.content
      ? {
          content: row.content,
          model: row.model,
          updatedAt: row.updated_at,
          followups: parseFollowups(row.followups),
        }
      : null
  }

  // 하루 상한을 센다(분석과 같은 카운터). 설정이 잘못됐거나 상한에 걸리면 던진다
  private async takeQuotaOrThrow(): Promise<void> {
    const limit = parseDailyLimit(process.env.AI_DAILY_LIMIT)
    if (limit === null) {
      console.error('AI_DAILY_LIMIT 설정이 잘못되어 AI 분석을 막았습니다')
      throw new Error('AI 분석 설정 오류입니다')
    }
    if (!(await takeDailyQuota(limit))) throw new Error(AI_DAILY_LIMIT_REACHED)
  }

  // 후속 질문. 분석과 같은 순서다: 잠금 → 자료 → 하루 상한 → 스트림.
  // AI가 도구를 부르면(이름이 run_backtest가 아니어도) 두 번째 Gemini 호출 몫으로 하루 상한을 1 더 센다(못 세면 질문 전체가 상한 초과로 끝난다).
  // 끝까지 받으면 목록에 붙이고(계산 결과 포함), 실패·취소하면 잠금만 푼다(질문 수에 세지 않는다)
  async streamFollowup(portfolioId: string, question: string): Promise<ReadableStream<string>> {
    const portfolio = await this.portfolios.getPortfolioById(portfolioId)
    if (!portfolio) throw new Error('포트폴리오를 찾을 수 없습니다')
    const claim = await claimFollowup(portfolio.id)
    if (!claim) throw new Error(FOLLOWUP_UNAVAILABLE)
    const release = () => releaseFollowup(claim.analysisId, claim.startedAt)

    let backtests: FollowupBacktests | undefined
    let chunks: AsyncGenerator<string>
    try {
      const [{ context, points }, etfs] = await Promise.all([
        this.loadContext(portfolio),
        prisma.etf_infos.findMany({
          select: { symbol: true, long_name: true, short_name: true },
          orderBy: { symbol: 'asc' },
        }),
      ])
      await this.takeQuotaOrThrow()
      chunks = askFollowupStream(portfolio, context, claim.analysis, claim.history, question, {
        etfs: etfs.map((etf) => ({ symbol: etf.symbol, name: etf.long_name ?? etf.short_name })),
        beforeSecondCall: () => this.takeQuotaOrThrow(),
        runBacktest: async (args) => {
          const known = new Set(etfs.map((etf) => etf.symbol))
          backtests = await this.runAlternatives(portfolio, points, args, known)
          return backtests ? toToolResponse(backtests) : { error: '도구 인자 형식이 틀렸습니다' }
        },
      })
    } catch (error) {
      await release()
      throw error
    }
    let answer = ''

    return new ReadableStream<string>({
      async pull(controller) {
        try {
          const { value, done } = await chunks.next()
          if (!done) {
            answer += value
            controller.enqueue(value)
            return
          }
          if (answer.trim()) {
            await appendFollowup(claim.analysisId, claim.startedAt, {
              question,
              answer,
              at: new Date().toISOString(),
              ...(backtests ? { backtests } : {}),
            })
          } else {
            await release()
          }
          controller.close()
        } catch (error) {
          console.error('ai followup stream error', error)
          await release().catch(() => {})
          controller.error(error)
        }
      },
      async cancel() {
        await chunks.return(undefined)
        await release()
      },
    })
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
      const { context } = await this.loadContext(portfolio)
      // 자료 준비가 끝난 뒤, Gemini를 부르기 직전에 센다(자료 조회 실패는 횟수를 쓰지 않는다).
      // 센 뒤 실패·취소해도 돌려주지 않는다 — 실제 할당량을 썼는지 확정할 수 없어 시도를 보수적으로 센다
      await this.takeQuotaOrThrow()
      // async generator라 Gemini 요청은 첫 next()(스트림 pull)에서 나간다
      chunks = analyzePortfolioStream(portfolio, context)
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

  // 대안 백테스트(도구 호출). 원래 포트폴리오가 계산된 달 범위로만 돌린다. 인자 형식이 틀리면 undefined
  private async runAlternatives(
    portfolio: PortfolioDTO,
    points: PortfolioSimulationMonthData[],
    args: unknown,
    knownSymbols: ReadonlySet<string>,
  ): Promise<FollowupBacktests | undefined> {
    const requested = parseToolArgs(args)
    if (!requested) return undefined
    const validated = requested.map((alt) => ({ alt, result: validateAlternative(alt.assets, knownSymbols) }))
    const symbols = [
      ...new Set(validated.flatMap(({ result }) => (result.ok ? result.assets.map((a) => a.symbol) : []))),
    ]
    const { startDate, endDate, rebalanceFrequency } = portfolio.setting
    const priceMap = buildMonthlyPriceMap(
      symbols.length > 0 ? await this.etfs.getEtfHistoryMonth(symbols, startDate, endDate) : [],
    )
    const months = points.map((point) => point.yearMonth)
    return {
      original: metricsFromValues(points.map((point) => point.performanceValue ?? point.portfolioValue)),
      alternatives: validated.map(({ alt, result }) => {
        if (!result.ok) {
          // 거절한 대안은 AI가 보낸 비중(퍼센트)을 0~1로만 바꿔 남긴다
          const assets = alt.assets.map((a) => ({ symbol: a.symbol, weight: a.weight / 100 }))
          return { assets, metrics: null, error: result.error }
        }
        const run = runAlternative({
          priceMap,
          assets: result.assets,
          initialAmount: portfolio.initialAmount,
          monthlyContribution: portfolio.monthlyContribution,
          rebalanceFrequency,
          months,
        })
        return 'metrics' in run
          ? { assets: result.assets, metrics: run.metrics, error: null }
          : { assets: result.assets, metrics: null, error: run.error }
      }),
    }
  }

  // 프롬프트 보조 자료와 그 바탕인 월별 시뮬레이션. 시뮬레이션은 상세 화면과 같은 함수로 다시 돌린다
  private async loadContext(
    portfolio: PortfolioDTO,
  ): Promise<{ context: AnalysisContext; points: PortfolioSimulationMonthData[] }> {
    const symbols = portfolio.assets.map((asset) => asset.symbol)
    const { startDate, endDate, rebalanceFrequency } = portfolio.setting
    const [prices, benchmarks, infos, composition] = await Promise.all([
      this.etfs.getEtfHistoryMonth(symbols, startDate, endDate),
      this.benchmarks.getBenchmarkForPeriod(BENCHMARK_SYMBOLS, startDate, endDate),
      prisma.etf_infos.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, long_name: true, short_name: true, category: true },
      }),
      this.etfs.getComposition(symbols),
    ])
    const points = simulateMonthlyPortfolio({
      priceMap: buildMonthlyPriceMap(prices),
      assets: portfolio.assets,
      initialAmount: portfolio.initialAmount,
      monthlyContribution: portfolio.monthlyContribution,
      rebalanceFrequency,
    })
    const context: AnalysisContext = {
      contribution: buildContributionSummary(points, portfolio.monthlyContribution),
      assets: infos.map((info) => ({
        symbol: info.symbol,
        name: info.long_name ?? info.short_name,
        category: info.category,
      })),
      yearlyReturns: yearlyReturns(points),
      drawdown: maxDrawdown(points),
      benchmarks: summarizeBenchmarks(benchmarks, points),
      riskRatios: calculateRiskRatios(points.map((point) => point.performanceValue ?? point.portfolioValue)),
      lookThrough: lookThrough(portfolio.assets, composition.sectors, composition.holdings),
    }
    return { context, points }
  }
}
