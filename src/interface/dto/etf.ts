// ETF 기본 정보 타입 정의
export interface EtfInfoDTO {
  // 기본 정보
  symbol: string // 티커
  shortName: string
  longName: string
  quoteType: string
  exchange: string
  currency: string
  market?: string
  industry?: string
  holdings?: EtfHolding[]
  sectors?: EtfSector[]
}

export const createEtfInfoDTO = (data: EtfInfoDTO): EtfInfoDTO => {
  return {
    symbol: data.symbol,
    shortName: data.shortName,
    longName: data.longName,
    quoteType: data.quoteType,
    exchange: data.exchange,
    currency: data.currency,
    market: data.market,
    industry: data.industry,
    holdings: data.holdings,
    sectors: data.sectors,
  }
}

export interface EtfPriceDTOBase {
  symbol: string
  open: number
  high: number
  low: number
  close: number
  volume: number
  adj_close: number
  dividend?: number
}

// 일일 가격 데이터 타입 정의
export interface EtfPriceDTO extends EtfPriceDTOBase {
  date: Date
}

export interface EtfPriceMonthlyDTO extends EtfPriceDTOBase {
  year_month: string
}

export const createEtfPriceMonthlyDTO = (
  data: EtfPriceMonthlyDTO,
): EtfPriceMonthlyDTO => {
  return {
    symbol: data.symbol,
    year_month: data.year_month,
    open: data.open,
    high: data.high,
    low: data.low,
    close: data.close,
    volume: data.volume,
    adj_close: data.adj_close,
    dividend: data.dividend,
  }
}

// 시계열 가격 데이터 타입 정의
export interface EtfTimeSeriesDTO {
  ticker: string
  prices: EtfPriceDTO[]
  startDate: Date
  endDate: Date
}

// ETF 검색 결과 타입 정의
export interface EtfSearchResultDTO {
  items: EtfInfoDTO[]
  total: number
}

export interface EtfTrendDTO {
  symbol: string
  prices: EtfPriceDTO[]
}

export interface EtfDetail {
  symbol: string // 티커
  holdings: EtfHolding[]
  sector: EtfSector[]
}

export const createEtfDetail = (data: EtfDetail): EtfDetail => {
  return {
    symbol: data.symbol,
    holdings: data.holdings,
    sector: data.sector,
  }
}

export interface EtfHolding {
  name: string
  symbol: string
  weight: number
}

export const createEtfHolding = (data: EtfHolding): EtfHolding => {
  return {
    name: data.name,
    symbol: data.symbol,
    weight: data.weight,
  }
}

export interface EtfSector {
  sectorName: string
  sectorWeight: number
}

export const createEtfSector = (data: EtfSector): EtfSector => {
  return {
    sectorName: data.sectorName,
    sectorWeight: data.sectorWeight,
  }
}

export interface EtfDetailDTO {
  symbol: string
  holdings: EtfHolding[]
  sector: EtfSector[]
}
