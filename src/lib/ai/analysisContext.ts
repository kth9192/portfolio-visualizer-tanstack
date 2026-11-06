import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import type { RiskRatios } from '#/lib/finance/metrics'
import { calculateMonthlyPortfolioMetrics, calculateRiskRatios } from '#/lib/finance/metrics'

// AI 분석 프롬프트에 넣을 보조 자료. 모두 이미 있는 데이터에서 계산한다(비율은 0~1)

export interface AssetInfo {
  symbol: string
  name: string | null
  category: string | null
}

export interface YearlyReturn {
  year: string
  return: number
  // 이 해에 포함된 달 수(첫 해·마지막 해는 12보다 적을 수 있다)
  months: number
}

export interface Drawdown {
  depth: number
  peakMonth: string
  troughMonth: string
  // 고점 가치를 처음 다시 넘은 달. 기간 안에 회복하지 못했으면 null
  recoveryMonth: string | null
}

export interface BenchmarkSummary extends RiskRatios {
  symbol: string
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
}

// etf_sector_weights·etf_holdings 행. weight는 그 ETF 안의 비율(0~1)이고 배치가 받은 현재 구성이다
export interface SectorRow {
  symbol: string
  sector: string
  weight: number
}

export interface HoldingRow {
  symbol: string
  name: string
  weight: number
}

// 포트폴리오 전체 대비 비율. 섹터·보유 종목 자료가 있는 ETF(주식 ETF)만 합산한다
export interface LookThrough {
  sectors: { sector: string; weight: number }[]
  // 여러 ETF에 같은 이름으로 들어 있으면 합산하고 sources에 모두 적는다
  holdings: { name: string; weight: number; sources: string[] }[]
  // 섹터 자료가 없는 종목(채권·현금성 등)과 그 비중 합
  uncovered: { symbols: string[]; weight: number }
}

export interface AnalysisContext {
  assets: AssetInfo[]
  yearlyReturns: YearlyReturn[]
  drawdown: Drawdown | null
  benchmarks: BenchmarkSummary[]
  lookThrough: LookThrough | null
  // 포트폴리오의 소르티노·칼마(월별 시뮬레이션 값으로 계산)
  riskRatios: RiskRatios
}

// Yahoo 섹터 키 → 프롬프트용 한국어(목록에 없는 키는 그대로 쓴다)
const SECTOR_LABELS: Record<string, string> = {
  technology: '기술',
  financial_services: '금융',
  healthcare: '헬스케어',
  consumer_cyclical: '경기소비재',
  consumer_defensive: '필수소비재',
  communication_services: '커뮤니케이션',
  industrials: '산업재',
  energy: '에너지',
  basic_materials: '소재',
  realestate: '부동산',
  utilities: '유틸리티',
}

// ETF 비중 × ETF 안의 섹터·종목 비중을 더해 포트폴리오가 실제로 무엇을 들고 있는지 근사한다.
// 보유 종목은 ETF마다 상위 몇 개만 있어 실제 합보다 작다. 자료가 하나도 없으면 null
export function lookThrough(
  assets: { symbol: string; weight: number }[],
  sectorRows: SectorRow[],
  holdingRows: HoldingRow[],
  maxHoldings = 10,
): LookThrough | null {
  const weightOf = new Map(assets.map((asset) => [asset.symbol, asset.weight]))
  const covered = new Set(sectorRows.map((row) => row.symbol).filter((symbol) => weightOf.has(symbol)))
  if (covered.size === 0) return null

  const sectors = new Map<string, number>()
  for (const row of sectorRows) {
    const weight = weightOf.get(row.symbol)
    if (weight === undefined) continue
    const label = SECTOR_LABELS[row.sector] ?? row.sector
    sectors.set(label, (sectors.get(label) ?? 0) + weight * row.weight)
  }

  const holdings = new Map<string, { weight: number; sources: string[] }>()
  for (const row of holdingRows) {
    const weight = weightOf.get(row.symbol)
    if (weight === undefined) continue
    const entry = holdings.get(row.name) ?? { weight: 0, sources: [] }
    entry.weight += weight * row.weight
    entry.sources.push(row.symbol)
    holdings.set(row.name, entry)
  }

  const uncoveredAssets = assets.filter((asset) => !covered.has(asset.symbol))
  return {
    sectors: [...sectors]
      .map(([sector, weight]) => ({ sector, weight }))
      .filter((s) => s.weight > 0)
      .sort((a, b) => b.weight - a.weight),
    holdings: [...holdings]
      .map(([name, entry]) => ({ name, ...entry }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, maxHoldings),
    uncovered: {
      symbols: uncoveredAssets.map((asset) => asset.symbol),
      weight: uncoveredAssets.reduce((sum, asset) => sum + asset.weight, 0),
    },
  }
}

// 연도별 수익률: 그해 마지막 달 가치 / 직전 해 마지막 달 가치(첫 해는 시작 달 가치) - 1
export function yearlyReturns(points: PortfolioSimulationMonthData[]): YearlyReturn[] {
  const result: YearlyReturn[] = []
  let base = points[0]?.portfolioValue
  points.forEach((point, index) => {
    const year = point.yearMonth.slice(0, 4)
    const next = points.at(index + 1)
    if (next?.yearMonth.startsWith(year)) return
    const months = points.filter((p, i) => i > 0 && p.yearMonth.startsWith(year)).length
    if (base && base > 0 && months > 0) {
      result.push({ year, return: point.portfolioValue / base - 1, months })
    }
    base = point.portfolioValue
  })
  return result
}

// 최대 낙폭 구간. 낙폭이 없으면 null
export function maxDrawdown(points: PortfolioSimulationMonthData[]): Drawdown | null {
  let peakIndex = 0
  let depth = 0
  let p = 0
  let t = 0
  for (let i = 0; i < points.length; i++) {
    if (points[i].portfolioValue > points[peakIndex].portfolioValue) peakIndex = i
    const peak = points[peakIndex].portfolioValue
    const current = peak > 0 ? points[i].portfolioValue / peak - 1 : 0
    if (current < depth) {
      depth = current
      p = peakIndex
      t = i
    }
  }
  if (depth === 0) return null
  const peakValue = points[p].portfolioValue
  const recovery = points.slice(t + 1).find((point) => point.portfolioValue >= peakValue)
  return {
    depth,
    peakMonth: points[p].yearMonth,
    troughMonth: points[t].yearMonth,
    recoveryMonth: recovery?.yearMonth ?? null,
  }
}

// 벤치마크는 포트폴리오와 같은 달 범위만 쓴다(상세 차트의 buildBenchmarkSeriesItems와 같은 기준)
export function summarizeBenchmarks(
  benchmarks: BenchmarkData[],
  points: PortfolioSimulationMonthData[],
): BenchmarkSummary[] {
  const firstMonth = points[0]?.yearMonth
  const lastMonth = points.at(-1)?.yearMonth
  if (!firstMonth || !lastMonth) return []

  const symbols = Array.from(new Set(benchmarks.map((row) => row.symbol)))
  return symbols.flatMap((symbol) => {
    const values = benchmarks
      .filter(
        (row) => row.symbol === symbol && row.year_month >= firstMonth && row.year_month <= lastMonth,
      )
      .sort((a, b) => a.year_month.localeCompare(b.year_month))
      .map((row) => row.cumulative_value)
    if (values.length < 2) return []
    const { totalReturn, cagr, mdd, volatility } = calculateMonthlyPortfolioMetrics(values)
    return [{ symbol, totalReturn, cagr, mdd, volatility, ...calculateRiskRatios(values) }]
  })
}
