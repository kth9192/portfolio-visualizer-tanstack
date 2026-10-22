import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { createPortfolioService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

export const getPortfoliosFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    const portfolioService = createPortfolioService()
    return portfolioService.getPortfolios()
  },
)

export const getPortfolioByIdFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ portfolioId: z.string() }))
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.getPortfolioById(data.portfolioId)
  })

const savePortfolioSchema = z.object({
  name: z.string(),
  initialAmount: z.number(),
  description: z.string().optional(),
  user_id: z.string().optional(),
  portfolio_id: z.string().optional(),
  assets: z.array(
    z.object({
      symbol: z.string(),
      weight: z.number(),
      shares: z.number(),
    }),
  ),
  setting: z.object({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    rebalanceFrequency: z.nativeEnum(RebalanceFrequency),
  }),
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
  .inputValidator(savePortfolioSchema)
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.savePortfolio(data)
  })

export const deletePortfolioFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ portfolioId: z.string() }))
  .handler(async ({ data }) => {
    const portfolioService = createPortfolioService()
    return portfolioService.deletePortfolio(data.portfolioId)
  })
