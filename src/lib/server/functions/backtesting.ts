import { createBacktestingRes } from '#/interface/dto/backtesting'
import { createETFService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

const backtestingSchema = z.object({
  ticker: z.string(),
  start_date: z.date(),
  end_date: z.date(),
})

export const getBacktesting = createServerFn({ method: 'GET' })
  .inputValidator(backtestingSchema)
  .handler(async ({ data }) => {
    const etfService = createETFService()
    const etfHistories = await etfService.getETFHistory(
      data.ticker.split(','),
      data.start_date,
      data.end_date,
    )

    return createBacktestingRes({
      priceInfos: etfHistories.map((item) => ({
        ...item,
        prices: item.prices.map((price) => ({ ...price, date: price.date })),
      })),
    })
  })

const backtestingMonthlySchema = z.object({
  ticker: z.string(),
  start_date: z.date(),
  end_date: z.date(),
})

export const getBacktestingMonthly = createServerFn({ method: 'GET' })
  .inputValidator(backtestingMonthlySchema)
  .handler(async ({ data }) => {
    const etfService = createETFService()
    const etfHistories = await etfService.getETFHistoryMonth(
      data.ticker.split(','),
      data.start_date,
      data.end_date,
    )

    return etfHistories
  })
