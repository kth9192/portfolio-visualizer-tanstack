import { createEtfService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

export const getEtfList = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createEtfService()
    return etfService.getEtfList()
  },
)

export const getEtfTrend = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createEtfService()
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
    const etfService = createEtfService()
    return etfService.getEtfHistory(
      data.ticker.split(','),
      data.start_date,
      data.end_date,
    )
  })
