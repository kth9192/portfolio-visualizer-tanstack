import type { RebalanceFrequency } from '../enum/rebanalceFrequency'
import type { ETFTimeSeriesDTO } from './etf'

export interface BacktestingReq {
  ticker: string[]
  startDate: Date | undefined
  endDate: Date | undefined
  rebalanceFrequency: RebalanceFrequency
}

export interface BacktestingRes {
  priceInfos: ETFTimeSeriesDTO[]
}

export const createBacktestingRes = ({
  priceInfos,
}: {
  priceInfos: ETFTimeSeriesDTO[]
}): BacktestingRes => ({ priceInfos })

export interface BacktestingSetting {
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
  tradingCost: number
}

export type MonthlyPriceData = { [month: string]: Record<string, number> | undefined }

export interface MonthlyBacktestAsset {
  symbol: string
  weight: number
}
