import type { AnalyzeRanking } from './analyze'

export interface MarketRankingResponse {
  // 미국 거래일(yyyy-MM-dd). 가격 데이터가 없어 알 수 없으면 null
  asOf: string | null
  comparedTo: string | null
  current: MarketRanking[]
  yesterday: MarketRanking[]
}

export interface MarketRanking extends AnalyzeRanking {
  change: number
  isNew?: boolean
}

export const createMarketRanking = (data: MarketRanking): MarketRanking => ({
  ...data,
  change: data.change,
  isNew: data.isNew,
})

export interface MarketAnalyzeData {
  id: number
  close: number
  date: Date
  high: number
  low: number
  open: number
  symbol: string
  tradingValue: number
  createdAt: Date
  updatedAt: Date
  volume: number
}

export const createMarketAnalyzeData = (
  data: MarketAnalyzeData,
): MarketAnalyzeData => ({ ...data })

export interface MarketTradingValueTrend {
  symbol: string
  shortName: string | undefined
  totalReturn2Y: number
  tradingValueGrowth2Y: number
  returnValueRatio: number
}

export const createMarketTradingValueTrend = (
  data: MarketTradingValueTrend,
): MarketTradingValueTrend => ({ ...data })

export interface MarketTrending extends MarketTradingValueTrend {
  logoUrl: string
}

export const createMarketTrending = (data: MarketTrending): MarketTrending => ({
  ...data,
})
