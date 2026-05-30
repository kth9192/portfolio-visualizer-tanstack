import { createBenchmarkService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

const benchmarkSchema = z.object({
  start_date: z.date(),
  end_date: z.date(),
  symbols: z.string().optional(),
})

export const getBenchmark = createServerFn({ method: 'GET' })
  .inputValidator(benchmarkSchema)
  .handler(async ({ data }) => {
    const symbols = data.symbols?.split(',') ?? ['VTI', 'QQQ']

    const benchmarkService = createBenchmarkService()
    const benchmarkInfos = await benchmarkService.getBenchmarkForPeriod(
      symbols,
      data.start_date,
      data.end_date,
    )

    return benchmarkInfos
  })
