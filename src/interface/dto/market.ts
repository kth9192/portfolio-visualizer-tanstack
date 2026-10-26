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

// 퍼센트 단위. 해당 기간 데이터가 없으면 null
export interface MarketTrendMetrics {
  symbol: string
  totalReturn2Y: number | null
  // 최근 3개월 평균 회전율의 1년 평균 대비 변화
  turnoverChange: number | null
  // 최근 1개월을 뺀 12개월 수익률
  momentum: number | null
}

export interface MarketTrending extends MarketTrendMetrics {
  shortName: string | undefined
  logoUrl: string
}
