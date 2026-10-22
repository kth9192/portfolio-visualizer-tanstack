import type { RebalanceFrequency } from '../enum/rebalanceFrequency'
import type { EtfTimeSeriesDTO } from './etf'

export interface BacktestingReq {
  ticker: string[]
  startDate: Date | undefined
  endDate: Date | undefined
  rebalanceFrequency: RebalanceFrequency
}

export interface BacktestingRes {
  priceInfos: EtfTimeSeriesDTO[]
}

export const createBacktestingRes = ({
  priceInfos,
}: {
  priceInfos: EtfTimeSeriesDTO[]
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
