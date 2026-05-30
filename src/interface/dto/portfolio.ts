import type { RebalanceFrequency } from '../enum/rebanalceFrequency'
import type { RiskType } from '../enum/riskType'
import type { BacktestingSetting } from './backtesting'
import type { ETFInfoDTO } from './etf'

export interface Portfolio {
  name: string
  description?: string
  amount: number
  remainCash: number
  assets: ETFAssetDTO[]
  setting: BacktestingSetting
}

export const emptyPortfolio: Portfolio = {
  name: '',
  description: '',
  assets: [],
  amount: 10000,
  remainCash: 0,
  setting: {} as BacktestingSetting,
}

// 포트폴리오에서 사용할 ETF 자산 타입 정의
export interface ETFAssetDTO extends ETFInfoDTO {
  weight: number // 0.0 ~ 1.0 사이의 값
  shares: number
}

export const createETFAssetDTO = (
  data: ETFInfoDTO,
  weight: number,
  shares: number,
): ETFAssetDTO => {
  return {
    symbol: data.symbol,
    shortName: data.shortName,
    longName: data.longName,
    quoteType: data.quoteType,
    exchange: data.exchange,
    currency: data.currency,
    market: data.market,
    sectors: data.sectors,
    industry: data.industry,
    weight: weight,
    shares: shares,
  }
}

export interface PortfolioSimulationData {
  date: Date
  cumulativeReturn: number
  cumulativeReturnsPercent: number
  shares: Record<string, number>
  dailyReturn: number
  portfolioValue: number
  cumulativeMultiplier: number
}

export interface PortfolioSimulationMonthData {
  yearMonth: string
  cumulativeReturn: number
  cumulativeReturnsPercent: number
  portfolioValue: number
  monthlyReturn: number
}

export interface PortfolioDTO {
  id: string
  name: string
  initialAmount: number
  created: Date
  updated: Date
  description?: string
  user_id?: string
  assets: PortfolioAssetDTO[]
  setting: PortfolioSettingDTO
  metrics: PortfolioMetricsDTO
}

export const createPortfolioDTO = (portfolioData: PortfolioDTO) => {
  return {
    id: portfolioData.id,
    name: portfolioData.name,
    initialAmount: portfolioData.initialAmount,
    created: portfolioData.created,
    updated: portfolioData.updated,
    description: portfolioData.description,
    user_id: portfolioData.user_id,
    assets: portfolioData.assets,
    setting: portfolioData.setting,
    metrics: portfolioData.metrics,
  }
}

export interface PortfolioAssetDTO {
  id: string
  portfolio_id: string
  symbol: string
  weight: number
  created: Date
  updated: Date
  shares: number
}

export const createPortfolioAssetDTO = (
  portfolioAssetData: PortfolioAssetDTO,
) => {
  return {
    id: portfolioAssetData.id,
    portfolio_id: portfolioAssetData.portfolio_id,
    symbol: portfolioAssetData.symbol,
    weight: portfolioAssetData.weight,
    shares: portfolioAssetData.shares,
    created: portfolioAssetData.created,
    updated: portfolioAssetData.updated,
  }
}

export interface PortfolioAssetCreateDTO {
  portfolio_id: string
  symbol: string
  weight: number
  shares: number
}

export const createPortfolioAssetCreateDTO = (
  portfolioAssetData: PortfolioAssetCreateDTO,
) => {
  return {
    portfolio_id: portfolioAssetData.portfolio_id,
    symbol: portfolioAssetData.symbol,
    weight: portfolioAssetData.weight,
    shares: portfolioAssetData.shares,
  }
}

export interface PortfolioSettingDTO {
  id: string
  portfolio_id: string
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
  created: Date
  updated: Date
}

export const createPortfolioSettingDTO = (
  portfolioSettingData: PortfolioSettingDTO,
) => {
  return {
    id: portfolioSettingData.id,
    portfolio_id: portfolioSettingData.portfolio_id,
    startDate: portfolioSettingData.startDate,
    endDate: portfolioSettingData.endDate,
    rebalanceFrequency: portfolioSettingData.rebalanceFrequency,
    created: portfolioSettingData.created,
    updated: portfolioSettingData.updated,
  }
}

export interface PortfolioSettingReqDTO {
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
}

export const createPortfolioSettingReqDTO = (
  portfolioSettingData: PortfolioSettingReqDTO,
) => {
  return {
    startDate: portfolioSettingData.startDate,
    endDate: portfolioSettingData.endDate,
    rebalanceFrequency: portfolioSettingData.rebalanceFrequency,
  }
}

export interface PortfolioMetricsDTO {
  id: string
  portfolio_id: string
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
  sharpRatio: number
  finalAmount: number
  created: Date
  updated: Date
}

export const createPortfolioMetricsDTO = (
  portfolioMetricsData: PortfolioMetricsDTO,
) => {
  return {
    id: portfolioMetricsData.id,
    portfolio_id: portfolioMetricsData.portfolio_id,
    totalReturn: portfolioMetricsData.totalReturn,
    cagr: portfolioMetricsData.cagr,
    mdd: portfolioMetricsData.mdd,
    volatility: portfolioMetricsData.volatility,
    sharpRatio: portfolioMetricsData.sharpRatio,
    finalAmount: portfolioMetricsData.finalAmount,
    created: portfolioMetricsData.created,
    updated: portfolioMetricsData.updated,
  }
}

export interface PortfolioMetricsReqDTO {
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
  sharpRatio: number
  finalAmount: number
}

export const createPortfolioMetricsReqDTO = (
  portfolioMetricsData: PortfolioMetricsReqDTO,
) => {
  return {
    totalReturn: portfolioMetricsData.totalReturn,
    cagr: portfolioMetricsData.cagr,
    mdd: portfolioMetricsData.mdd,
    volatility: portfolioMetricsData.volatility,
    sharpRatio: portfolioMetricsData.sharpRatio,
    finalAmount: portfolioMetricsData.finalAmount,
  }
}

export interface PortfolioCreateDTO {
  name: string
  initialAmount: number
  description?: string
  user_id?: string
  portfolio_id?: string
  assets: PortfolioAssetReqDTO[]
  setting: PortfolioSettingReqDTO
  metrics: PortfolioMetricsReqDTO
}

export const createPortfolioReqDTO = (portfolioData: PortfolioCreateDTO) => {
  return {
    name: portfolioData.name,
    initialAmount: portfolioData.initialAmount,
    description: portfolioData.description,
    user_id: portfolioData.user_id,
    portfolio_id: portfolioData.portfolio_id,
    assets: portfolioData.assets,
    setting: portfolioData.setting,
    metrics: portfolioData.metrics,
  }
}

export interface PortfolioAssetReqDTO {
  symbol: string
  weight: number
  shares: number
}

export const createPortfolioAssetReqDTO = (data: PortfolioAssetReqDTO) => {
  return {
    symbol: data.symbol,
    weight: data.weight,
    shares: data.shares,
  }
}

export interface PortfolioPreset {
  id: string
  name: string
  description: string
  riskType: RiskType
  rebalanceFrequency: RebalanceFrequency
  assets: PortfolioAssetReqDTO[]
}

export interface PortfolioAssetPackage {
  name: string
  assets: PortfolioAssetReqDTO[]
  rebalanceFrequency: RebalanceFrequency
}

export const createPortfolioAssetPackage = (data: PortfolioAssetPackage) => {
  return {
    name: data.name,
    assets: data.assets,
    rebalanceFrequency: data.rebalanceFrequency,
  }
}
