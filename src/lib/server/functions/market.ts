import { createMarketService } from '#/lib/server/services.server'
import type { MarketRankingResponse, MarketTrending } from '#/interface/dto/market'
import { createServerFn } from '@tanstack/react-start'

export interface MarketPageData {
  stockRankings: MarketRankingResponse
  trendingData: MarketTrending[]
}

export const getMarketDataFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<MarketPageData> => {
    const marketService = createMarketService()
    const stockRankings = await marketService.getUsStockRanking()
    const rawTrending = await marketService.getTradingVolumeTrending(
      stockRankings.current.map((item) => item.symbol),
    )

    const trendingData: MarketTrending[] = rawTrending.map((item) => ({
      ...item,
      logoUrl:
        stockRankings.current.find((i) => i.symbol === item.symbol)?.logoUrl ??
        '',
      shortName:
        stockRankings.current.find((i) => i.symbol === item.symbol)
          ?.shortName ?? item.shortName,
    }))

    return { stockRankings, trendingData }
  },
)
