import { DEFAULT_TICKERS } from '#/lib/resource'
import { utcYearMonth } from '#/lib/calendarDate'
import type { PrismaClient } from '#/generated/prisma/client'
import type {
  EtfDetailDTO,
  EtfInfoDTO,
  EtfPriceDTO,
  EtfPriceMonthlyDTO,
} from '#/interface/dto/etf'

import {
  createEtfHolding,
  createEtfInfoDTO,
  createEtfPriceMonthlyDTO,
  createEtfSector,
} from '#/interface/dto/etf'
import { prisma } from '#/lib/prisma'
import type { HoldingRow, SectorRow } from '#/lib/finance/analysis'

export class EtfService {
  private prisma: PrismaClient

  constructor() {
    this.prisma = prisma
  }

  async getEtfList(): Promise<EtfInfoDTO[]> {
    try {
      const [etfs, allHoldings, allSectorWeights, firstMonths] =
        await Promise.all([
          this.prisma.etf_infos.findMany({
            orderBy: { symbol: 'asc' },
          }),
          this.prisma.etf_holdings.findMany({
            orderBy: { symbol: 'asc' },
          }),
          this.prisma.etf_sector_weights.findMany({
            orderBy: { symbol: 'asc' },
          }),
          this.prisma.etf_prices_monthly.groupBy({
            by: ['symbol'],
            _min: { year_month: true },
          }),
        ])
      const firstMonthMap = new Map(
        firstMonths.map((row) => [row.symbol, row._min.year_month]),
      )

      const holdingsMap = new Map<string, typeof allHoldings>()
      const sectorsMap = new Map<string, typeof allSectorWeights>()

      allHoldings.forEach((holding) => {
        if (!holdingsMap.has(holding.symbol)) {
          holdingsMap.set(holding.symbol, [])
        }
        holdingsMap.get(holding.symbol)!.push(holding)
      })

      allSectorWeights.forEach((sector) => {
        if (!sectorsMap.has(sector.symbol)) {
          sectorsMap.set(sector.symbol, [])
        }
        sectorsMap.get(sector.symbol)!.push(sector)
      })

      return etfs.map((item) => {
        const etfHoldings = holdingsMap.get(item.symbol) || []
        const etfSectors = sectorsMap.get(item.symbol) || []

        return createEtfInfoDTO({
          ...item,
          firstMonth: firstMonthMap.get(item.symbol) ?? undefined,
          shortName: item.short_name || '',
          longName: item.long_name || '',
          quoteType: item.quote_type || '',
          exchange: item.exchange || '',
          currency: item.currency || '',
          holdings: etfHoldings.map((holding) =>
            createEtfHolding({
              symbol: holding.symbol,
              name: holding.name,
              weight: holding.weight.toNumber(),
            }),
          ),
          sectors: etfSectors.map((sector) =>
            createEtfSector({
              sectorName: sector.sector,
              sectorWeight: sector.weight.toNumber(),
            }),
          ),
        })
      })
    } catch (error) {
      console.error('getEtfList error', error)
      throw error
    }
  }

  async getTrends(): Promise<EtfPriceDTO[]> {
    try {
      const result = await Promise.all(
        DEFAULT_TICKERS.map(async (ticker) => {
          const prices = await this.prisma.etf_prices.findMany({
            where: {
              symbol: ticker,
            },
            orderBy: [{ date: 'desc' }],
            take: 2,
          })

          return prices
        }),
      )

      const test = result.flat()

      return test.map((item) => ({
        id: Number(item.id),
        symbol: item.symbol,
        date: item.date,
        open: Number(item.open || 0),
        high: Number(item.high || 0),
        low: Number(item.low || 0),
        close: Number(item.close),
        adj_close: Number(item.adj_close || item.close),
        volume: Number(item.volume || 0),
        dividend: Number(item.dividend || 0),
      }))
    } catch (error) {
      console.error('getTrends error', error)
      throw error
    }
  }

  async getEtfHistoryMonth(
    symbols: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<EtfPriceMonthlyDTO[]> {
    try {
      // 고른 시작 달·끝 달을 모두 포함하도록 년월로 거른다.
      // 월별 행의 date는 그달 마지막 거래일이라, 끝 날짜(예: 10월 1일)와 비교하면 끝 달이 빠진다
      const pricesData = await this.prisma.etf_prices_monthly.findMany({
        where: {
          symbol: {
            in: symbols,
          },
          year_month: {
            gte: utcYearMonth(startDate),
            lte: utcYearMonth(endDate),
          },
        },
        orderBy: [{ symbol: 'asc' }, { date: 'asc' }],
      })

      return pricesData.map((price) =>
        createEtfPriceMonthlyDTO({
          symbol: price.symbol,
          year_month: price.year_month,
          open: Number(price.open || 0),
          high: Number(price.high || 0),
          low: Number(price.low || 0),
          close: Number(price.close),
          adj_close: Number(price.adj_close || price.close),
          volume: Number(price.volume || 0),
          dividend: Number(price.dividend || 0),
        }),
      )
    } catch (error) {
      console.error('ETF 히스토리 조회 실패:', error)
      throw error
    }
  }

  // 한 종목의 기본 정보. 없는 심볼이면 null(getEtfList는 전체 테이블을 읽어 재사용하지 않는다)
  async getEtfDetail(symbol: string): Promise<EtfDetailDTO | null> {
    const row = await this.prisma.etf_infos.findUnique({
      where: { symbol },
      select: {
        symbol: true,
        long_name: true,
        category: true,
        fund_family: true,
        total_assets: true,
        inception_date: true,
      },
    })
    if (!row) return null
    return {
      symbol: row.symbol,
      longName: row.long_name,
      category: row.category,
      fundFamily: row.fund_family,
      totalAssets: row.total_assets === null ? null : Number(row.total_assets),
      // @db.Date는 UTC 자정으로 온다
      inceptionDate: row.inception_date?.toISOString().slice(0, 10) ?? null,
    }
  }

  // 지정한 종목의 섹터 비중·상위 보유 종목(현재 구성). 상세 화면과 AI 분석이 같이 쓴다
  async getComposition(
    symbols: string[],
  ): Promise<{ sectors: SectorRow[]; holdings: HoldingRow[] }> {
    const [sectors, holdings] = await Promise.all([
      this.prisma.etf_sector_weights.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, sector: true, weight: true },
      }),
      this.prisma.etf_holdings.findMany({
        where: { symbol: { in: symbols } },
        select: { symbol: true, name: true, weight: true },
      }),
    ])
    return {
      sectors: sectors.map((row) => ({ ...row, weight: Number(row.weight) })),
      holdings: holdings.map((row) => ({ ...row, weight: Number(row.weight) })),
    }
  }
}
