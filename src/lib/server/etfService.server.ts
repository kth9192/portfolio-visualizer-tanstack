import { utcYearMonth } from '#/lib/calendarDate'
import type { PrismaClient } from '#/generated/prisma/client'
import type {
  EtfInfoDTO,
  EtfPriceDTO,
  EtfPriceMonthlyDTO,
  EtfTimeSeriesDTO,
} from '#/interface/dto/etf'

import {
  createEtfHolding,
  createEtfInfoDTO,
  createEtfPriceMonthlyDTO,
  createEtfSector,
} from '#/interface/dto/etf'
import { prisma } from '#/lib/prisma'

export class EtfService {
  private static DEFAULT_TICKERS = ['VOO', 'QQQ', 'VTI', 'BND', 'VXUS']

  private prisma: PrismaClient

  constructor() {
    this.prisma = prisma
  }

  async getEtfList(): Promise<EtfInfoDTO[]> {
    try {
      const [etfs, allHoldings, allSectorWeights] = await Promise.all([
        this.prisma.etf_infos.findMany({
          orderBy: { symbol: 'asc' },
        }),
        this.prisma.etf_holdings.findMany({
          orderBy: { symbol: 'asc' },
        }),
        this.prisma.etf_sector_weights.findMany({
          orderBy: { symbol: 'asc' },
        }),
      ])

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

  async getEtfHistory(
    symbols: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<EtfTimeSeriesDTO[]> {
    try {
      const pricesData = await this.prisma.etf_prices.findMany({
        where: {
          symbol: {
            in: symbols,
          },
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: [{ symbol: 'asc' }, { date: 'asc' }],
      })

      const groupedData = pricesData.reduce(
        (acc, price) => {
          ;(acc[price.symbol] ??= []).push({
            symbol: price.symbol,
            date: price.date,
            open: Number(price.open || 0),
            high: Number(price.high || 0),
            low: Number(price.low || 0),
            close: Number(price.close),
            adj_close: Number(price.adj_close || price.close),
            volume: Number(price.volume || 0),
            dividend: Number(price.dividend || 0),
          })
          return acc
        },
        {} as Record<string, EtfPriceDTO[]>,
      )

      // EtfTimeSeriesDTO 형태로 변환
      return Object.entries(groupedData).map(([symbol, prices]) => ({
        ticker: symbol,
        prices,
        startDate,
        endDate,
      }))
    } catch (error) {
      console.error('ETF 히스토리 조회 실패:', error)
      throw new Error('ETF 가격 데이터를 가져올 수 없습니다.')
    }
  }

  async getTrends(): Promise<EtfPriceDTO[]> {
    try {
      const result = await Promise.all(
        EtfService.DEFAULT_TICKERS.map(async (ticker) => {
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
}
