import type { PrismaClient } from '#/generated/prisma/client'
import { prisma } from '#/lib/prisma'
import type {
  MarketRankingResponse,
  MarketTradingValueTrend,
} from '#/interface/dto/market'
import {
  createMarketRanking,
  createMarketTradingValueTrend,
} from '#/interface/dto/market'
import type { Decimal } from '@prisma/client/runtime/client'
import { format, subDays, subYears } from 'date-fns'

const MAX_START_GAP_DAYS = 10

export class MarketService {
  private prisma: PrismaClient

  constructor() {
    this.prisma = prisma
  }

  // 달력으로 휴장일을 거르지 않고 DB에 있는 스냅샷 날짜를 그대로 쓴다.
  // 스냅샷은 한국 시간 화~토에 쌓여서 주말을 거르면 금요일 종가를 놓친다.
  private async getLatestSnapshotDate(before?: Date): Promise<Date | null> {
    const latest = await this.prisma.analyze_ranking.findFirst({
      where: before ? { snapshot_date: { lt: before } } : undefined,
      orderBy: { snapshot_date: 'desc' },
      select: { snapshot_date: true },
    })

    return latest?.snapshot_date ?? null
  }

  private async requireLatestSnapshotDate(): Promise<Date> {
    const snapshotDate = await this.getLatestSnapshotDate()
    if (!snapshotDate) {
      throw new Error('No market ranking snapshot found')
    }
    return snapshotDate
  }

  // 거래 동향 표의 대상 종목. 순위와 따로 조회해도 같은 최신 스냅샷을 쓴다
  async getLatestSnapshotSymbols() {
    const snapshotDate = await this.requireLatestSnapshotDate()
    return this.prisma.analyze_ranking.findMany({
      where: { snapshot_date: snapshotDate },
      select: { symbol: true, short_name: true, logo_url: true },
    })
  }

  // 스냅샷은 수집일 날짜로 저장되고 그 전 미국 거래일 종가를 담는다.
  // 수집일보다 앞선 마지막 가격 데이터 날짜를 거래일로 본다.
  private async getTradingDate(snapshotDate: Date): Promise<string | null> {
    const latest = await this.prisma.analyze_data.findFirst({
      where: { date: { lt: snapshotDate } },
      orderBy: { date: 'desc' },
      select: { date: true },
    })

    // @db.Date는 UTC 자정으로 오므로 서버 시간대와 상관없이 날짜 부분만 쓴다
    return latest ? latest.date.toISOString().slice(0, 10) : null
  }

  async getUsStockRanking(): Promise<MarketRankingResponse> {
    const snapshotDate = await this.requireLatestSnapshotDate()
    // 수집 첫날처럼 이전 스냅샷이 없으면 순위만 보여 주고 비교는 비운다
    const prevSnapshotDate = await this.getLatestSnapshotDate(snapshotDate)

    const [result, prevResult, asOf, comparedTo] = await Promise.all([
      this.prisma.analyze_ranking.findMany({
        where: { snapshot_date: snapshotDate },
      }),
      prevSnapshotDate
        ? this.prisma.analyze_ranking.findMany({
            where: { snapshot_date: prevSnapshotDate },
          })
        : [],
      this.getTradingDate(snapshotDate),
      prevSnapshotDate ? this.getTradingDate(prevSnapshotDate) : null,
    ])

    const prevRankMap = new Map(
      prevResult.map((prev) => [prev.symbol, Number(prev.rank)]),
    )

    return {
      asOf,
      comparedTo,
      current: result.map((item) => {
        const prevRank = prevRankMap.get(item.symbol)
        const isNew = prevSnapshotDate !== null && prevRank === undefined

        return createMarketRanking({
          id: Number(item.id),
          symbol: item.symbol,
          shortName: item.short_name ?? undefined,
          marketCap: Number(item.market_cap),
          regularMarketPrice: Number(item.regular_market_price),
          regularMarketVolume: Number(item.regular_market_volume),
          regularTradingValue: Number(item.regular_trading_value),
          rank: Number(item.rank),
          snapshotDate: item.snapshot_date,
          createdAt: item.created_at,
          logoUrl: item.logo_url ?? undefined,
          // 순위는 숫자가 작을수록 높으므로 양수가 상승이다
          change: prevRank === undefined ? 0 : prevRank - Number(item.rank),
          isNew,
        })
      }),
      yesterday: prevResult.map((item) =>
        createMarketRanking({
          id: Number(item.id),
          symbol: item.symbol,
          shortName: item.short_name ?? undefined,
          marketCap: Number(item.market_cap),
          regularMarketPrice: Number(item.regular_market_price),
          regularMarketVolume: Number(item.regular_market_volume),
          regularTradingValue: Number(item.regular_trading_value),
          rank: Number(item.rank),
          snapshotDate: item.snapshot_date,
          createdAt: item.created_at,
          logoUrl: item.logo_url ?? undefined,
          // 비교 기준이 없는 스냅샷이므로 변동은 계산하지 않는다
          change: 0,
          isNew: false,
        }),
      ),
    }
  }

  async getTradingVolumeTrending(
    symbols: string[],
  ): Promise<MarketTradingValueTrend[]> {
    const startDate = format(subYears(new Date(), 2), 'yyyy-MM-dd')
    const endDate = format(subDays(new Date(), 1), 'yyyy-MM-dd')

    const names = await this.prisma.analyze_ranking.findMany({
      where: {
        snapshot_date: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      select: {
        short_name: true,
        symbol: true,
      },
    })

    const rawData = await this.prisma.analyze_data.findMany({
      where: {
        symbol: { in: symbols },
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      select: {
        symbol: true,
        date: true,
        close: true,
        adjclose: true,
        trading_value: true,
      },
      orderBy: [{ symbol: 'asc' }, { date: 'asc' }],
    })

    type MarketDataPoint = {
      symbol: string
      date: Date
      close: Decimal | null
      adjclose: Decimal | null
      trading_value: Decimal
    }

    const metricsMap = new Map<string, MarketDataPoint[]>()

    rawData.forEach((item) => {
      if (item.adjclose === null) return
      if (!metricsMap.has(item.symbol)) {
        metricsMap.set(item.symbol, [])
      }
      metricsMap.get(item.symbol)!.push(item)
    })

    const results = Array.from(metricsMap.entries()).map(([symbol, data]) => {
      const sortedData = data.sort(
        (pre, post) =>
          new Date(pre.date).getTime() - new Date(post.date).getTime(),
      )
      const shortName =
        names.find((rawItem) => rawItem.symbol === symbol)?.short_name ?? ''

      // 첫 데이터가 기간 시작보다 늦으면 2년 값으로 비교할 수 없어 비워 둔다.
      // 시작일이 주말·연휴에 걸려도 첫 거래일이 잡히도록 여유를 둔다.
      const startGapDays =
        (sortedData[0].date.getTime() - new Date(startDate).getTime()) /
        (24 * 60 * 60 * 1000)
      if (startGapDays > MAX_START_GAP_DAYS) {
        return createMarketTradingValueTrend({
          symbol,
          shortName,
          totalReturn2Y: null,
          tradingValueGrowth2Y: null,
          returnValueRatio: null,
        })
      }

      const baseData = sortedData.slice(0, 30)
      const recentData = sortedData.slice(-30)

      // 수익률
      const startPrice = Number(sortedData[0].adjclose)
      const endPrice = Number(sortedData[sortedData.length - 1].adjclose)
      const totalReturn2Y = ((endPrice - startPrice) / startPrice) * 100

      // 거래대금 증가율
      const recentAvg =
        recentData.reduce((acc, item) => acc + Number(item.trading_value), 0) /
        recentData.length
      const baseAvg =
        baseData.reduce((acc, item) => acc + Number(item.trading_value), 0) /
        baseData.length
      const tradingValueGrowth2Y = ((recentAvg - baseAvg) / baseAvg) * 100

      // 수익률/거래대금 증가율
      // > 1.0: 관심대비 가격 상승
      // < 1.0: 관심대비 덜 오른 가격
      const returnValueRatio =
        tradingValueGrowth2Y !== 0 ? totalReturn2Y / tradingValueGrowth2Y : 0

      return createMarketTradingValueTrend({
        symbol,
        shortName,
        totalReturn2Y: Number(totalReturn2Y.toFixed(2)),
        tradingValueGrowth2Y: Number(tradingValueGrowth2Y.toFixed(2)),
        returnValueRatio: Number(returnValueRatio.toFixed(2)),
      })
    })

    return results
  }
}
