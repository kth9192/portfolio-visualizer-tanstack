import { createETFService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

export const getETFList = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createETFService()
    return etfService.getETFList()
  },
)

export const getETFTrend = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createETFService()
    return etfService.getTrends()
  },
)

const priceHistorySchema = z.object({
  ticker: z.string(),
  start_date: z.date(),
  end_date: z.date(),
})

export const getPriceHistory = createServerFn({ method: 'GET' })
  .inputValidator(priceHistorySchema)
  .handler(async ({ data }) => {
    const etfService = createETFService()
    return etfService.getETFHistory(
      data.ticker.split(','),
      data.start_date,
      data.end_date,
    )
  })
