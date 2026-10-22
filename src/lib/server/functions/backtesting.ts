import { createEtfService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

const backtestingMonthlySchema = z.object({
  ticker: z.string(),
  start_date: z.date(),
  end_date: z.date(),
})

export const getBacktestingMonthly = createServerFn({ method: 'GET' })
  .inputValidator(backtestingMonthlySchema)
  .handler(async ({ data }) => {
    const etfService = createEtfService()
    const etfHistories = await etfService.getEtfHistoryMonth(
      data.ticker.split(','),
      data.start_date,
      data.end_date,
    )

    return etfHistories
  })
