import { utcYearMonth } from '#/lib/calendarDate'
import type { PrismaClient } from '#/generated/prisma/client'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import { createBenchmarkData } from '#/interface/dto/benchmark'
import { prisma } from '#/lib/prisma'

export class BenchmarkService {
  private prisma: PrismaClient

  constructor() {
    this.prisma = prisma
  }

  async getBenchmarkForPeriod(
    symbols: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<BenchmarkData[]> {
    try {
      // 서버 시간대와 무관하게 UTC 기준으로 년월을 만든다(클라이언트가 달력 날짜의 UTC 자정으로 보낸다)
      const startYearMonth = utcYearMonth(startDate)
      const endYearMonth = utcYearMonth(endDate)

      const result = await this.prisma.benchmark_data.findMany({
        where: {
          symbol: {
            in: symbols,
          },
          year_month: {
            gte: startYearMonth,
            lte: endYearMonth,
          },
        },
      })

      return result.map((item) =>
        createBenchmarkData({
          symbol: item.symbol,
          year_month: item.year_month,
          monthly_return: Number(item.monthly_return),
          cumulative_value: Number(item.cumulative_value),
          close: Number(item.close),
        }),
      )
    } catch (error) {
      console.error('getBenchmarkForPeriod error', error)
      throw error
    }
  }
}
