import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { createPortfolioService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'
import { portfolioAssetsSchema } from '#/interface/schema/portfolio'
import { latestClosedYearMonth, utcYearMonth } from '#/lib/calendarDate'

export const getPortfoliosFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    const portfolioService = createPortfolioService()
    return portfolioService.getPortfolios()
  },
)

export const getPortfolioByIdFn = createServerFn({ method: 'GET' })
  .validator(z.object({ portfolioId: z.string() }))
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.getPortfolioById(data.portfolioId)
  })

const savePortfolioSchema = z.object({
  name: z.string(),
  initialAmount: z.number(),
  monthlyContribution: z.number().min(0).max(10000000).default(0),
  description: z.string().optional(),
  user_id: z.string().optional(),
  portfolio_id: z.string().optional(),
  assets: portfolioAssetsSchema,
  setting: z
    .object({
      startDate: z.coerce.date(),
      endDate: z.coerce.date(),
      rebalanceFrequency: z.nativeEnum(RebalanceFrequency),
    })
    // 화면(백테스트)은 지난달까지만 고르게 한다. 화면을 거치지 않은 저장도 같은 기준으로 막는다
    .refine(
      (setting) => utcYearMonth(setting.endDate) <= latestClosedYearMonth(),
      { message: '종료 월은 지난달까지 저장할 수 있습니다', path: ['endDate'] },
    ),
  metrics: z.object({
    totalReturn: z.number(),
    cagr: z.number(),
    mdd: z.number(),
    volatility: z.number(),
    sharpRatio: z.number(),
    finalAmount: z.number(),
  }),
})

export const savePortfolioFn = createServerFn({ method: 'POST' })
  .validator(savePortfolioSchema)
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.savePortfolio(data)
  })

export const deletePortfolioFn = createServerFn({ method: 'POST' })
  .validator(z.object({ portfolioId: z.string() }))
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.deletePortfolio(data.portfolioId)
  })
