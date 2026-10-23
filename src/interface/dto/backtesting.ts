import type { RebalanceFrequency } from '../enum/rebalanceFrequency'

export interface BacktestingReq {
  ticker: string[]
  startDate: Date | undefined
  endDate: Date | undefined
  rebalanceFrequency?: RebalanceFrequency
}

export interface BacktestingSetting {
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
  tradingCost: number
}
