import { createMarketService } from '#/lib/server/services.server'
import type {
  MarketRankingResponse,
  MarketTrending,
} from '#/interface/dto/market'
import { createServerFn } from '@tanstack/react-start'

// 순위와 거래 동향은 따로 조회해서 한쪽이 실패해도 다른 쪽은 보여 준다
export const getMarketRankingFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<MarketRankingResponse> =>
    createMarketService().getUsStockRanking(),
)

export const getMarketTrendFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<MarketTrending[]> => {
    const marketService = createMarketService()
    const snapshotItems = await marketService.getLatestSnapshotSymbols()
    const rawTrending = await marketService.getTradingVolumeTrending(
      snapshotItems.map((item) => item.symbol),
    )

    // 가격 데이터가 아예 없는 종목도 '데이터 부족'으로 남겨 표 대상 수를 순위와 맞춘다
    return snapshotItems.map((item) => {
      const trend = rawTrending.find((raw) => raw.symbol === item.symbol)
      return {
        symbol: item.symbol,
        shortName: item.short_name ?? trend?.shortName,
        logoUrl: item.logo_url ?? '',
        totalReturn2Y: trend?.totalReturn2Y ?? null,
        tradingValueGrowth2Y: trend?.tradingValueGrowth2Y ?? null,
        returnValueRatio: trend?.returnValueRatio ?? null,
      }
    })
  },
)
