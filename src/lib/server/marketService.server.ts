import type { PrismaClient } from '#/generated/prisma/client'
import { prisma } from '#/lib/prisma'
import type {
  MarketRankingResponse,
  MarketTrendMetrics,
} from '#/interface/dto/market'
import { createMarketRanking } from '#/interface/dto/market'
import { computeTrendMetrics } from '#/lib/server/marketTrendMetrics'
import { pickDisplayedRanking } from '#/lib/server/marketShareClasses'
import type { TrendPoint } from '#/lib/server/marketTrendMetrics'
import { format, subDays, subYears } from 'date-fns'

const MARKET_CLOSE_OFFSET_MS = 21 * 60 * 60 * 1000
// 화면에 보여 주는 회사 수. 수집 개수(cap-tracker)와 따로 둔다
const DISPLAY_LIMIT = 30

const toDisplayed = <T extends { symbol: string; rank: bigint }>(rows: T[]) =>
  pickDisplayedRanking(
    rows.map(({ rank, ...row }) => ({ ...row, rank: Number(rank) })),
    DISPLAY_LIMIT,
  )

export class MarketService {
  private prisma: PrismaClient

  constructor() {
    this.prisma = prisma
  }

  // 달력으로 휴장일을 거르지 않고 DB에 있는 스냅샷 날짜를 그대로 쓴다.
  // 스냅샷 날짜는 수집 배치(cap-tracker, 평일 23:30 UTC 예약)가 실행된 UTC 날짜다.
  // 실행이 자정을 넘기면 다음 날(화~토)로 찍혀서, 주말을 거르면 금요일 종가를 놓친다.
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
    const items = await this.prisma.analyze_ranking.findMany({
      where: { snapshot_date: snapshotDate },
      select: { symbol: true, short_name: true, logo_url: true, rank: true },
    })
    return toDisplayed(items)
  }

  // 스냅샷은 수집 시점의 마지막 종가를 담는다. 실행이 자정 전이면 스냅샷 날짜가
  // 거래일과 같고, 넘기면 다음 날이라 스냅샷 날짜만으로는 거래일을 정할 수 없다.
  // 수집 시각에서 21시간을 빼면 미국 장 마감(동부 16:00 = 20:00~21:00 UTC) 뒤
  // 다음 장 마감 전까지가 그 거래일 날짜로 모인다. 그 날짜 이하의 마지막 가격
  // 날짜를 거래일로 본다(2026-10-26 기준 스냅샷 214개의 현재가와 종가로 대조해 모두 일치).
  private async getTradingDate(snapshotDate: Date): Promise<string | null> {
    const snapshot = await this.prisma.analyze_ranking.findFirst({
      where: { snapshot_date: snapshotDate },
      orderBy: { created_at: 'asc' },
      select: { created_at: true },
    })
    if (!snapshot) return null

    const cutoff = new Date(
      new Date(snapshot.created_at.getTime() - MARKET_CLOSE_OFFSET_MS)
        .toISOString()
        .slice(0, 10),
    )
    const latest = await this.prisma.analyze_data.findFirst({
      where: { date: { lte: cutoff } },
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

    const [rawResult, rawPrevResult, asOf, comparedTo] = await Promise.all([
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

    // 같은 회사의 다른 주식 종류를 빼고 순위를 다시 매긴다. 전날도 같은 규칙이라야
    // 빠진 자리 때문에 생기는 가짜 순위 변동이 없다
    const result = toDisplayed(rawResult)
    const prevResult = toDisplayed<(typeof rawResult)[number]>(rawPrevResult)

    const prevRankMap = new Map(
      prevResult.map((prev) => [prev.symbol, prev.rank]),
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
          rank: item.rank,
          snapshotDate: item.snapshot_date,
          createdAt: item.created_at,
          logoUrl: item.logo_url ?? undefined,
          // 순위는 숫자가 작을수록 높으므로 양수가 상승이다
          change: prevRank === undefined ? 0 : prevRank - item.rank,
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
          rank: item.rank,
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

  async getTrendMetrics(symbols: string[]): Promise<MarketTrendMetrics[]> {
    // 서버 시간대와 상관없이 날짜만 비교하도록 yyyy-MM-dd로 잘라 UTC 자정으로 만든다
    const toDate = (date: Date) => new Date(format(date, 'yyyy-MM-dd'))
    const today = new Date()
    const twoYearStart = toDate(subYears(today, 2))
    const oneYearStart = toDate(subYears(today, 1))

    const rawData = await this.prisma.analyze_data.findMany({
      where: {
        symbol: { in: symbols },
        date: { gte: twoYearStart, lte: toDate(subDays(today, 1)) },
      },
      select: { symbol: true, date: true, adjclose: true, volume: true },
      orderBy: [{ symbol: 'asc' }, { date: 'asc' }],
    })

    const pointsBySymbol = new Map<string, TrendPoint[]>()
    for (const item of rawData) {
      if (item.adjclose === null) continue
      const points = pointsBySymbol.get(item.symbol) ?? []
      points.push({
        date: item.date,
        adjclose: Number(item.adjclose),
        volume: Number(item.volume),
      })
      pointsBySymbol.set(item.symbol, points)
    }

    return Array.from(pointsBySymbol.entries()).map(([symbol, points]) => ({
      symbol,
      ...computeTrendMetrics(points, twoYearStart, oneYearStart),
    }))
  }
}
