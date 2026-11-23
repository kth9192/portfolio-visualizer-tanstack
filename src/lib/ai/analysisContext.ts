import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import type { ContributionSummary } from '#/lib/finance/contribution'
import type { RiskRatios } from '#/lib/finance/metrics'
import { calculateMonthlyPortfolioMetrics, calculateRiskRatios } from '#/lib/finance/metrics'
import type { Drawdown, LookThrough, YearlyReturn } from '#/lib/finance/analysis'

// AI 분석 프롬프트에 넣을 보조 자료. 모두 이미 있는 데이터에서 계산한다(비율은 0~1)

export interface AssetInfo {
  symbol: string
  name: string | null
  category: string | null
}

export interface BenchmarkSummary extends RiskRatios {
  symbol: string
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
}

export interface AnalysisContext {
  contribution: ContributionSummary | null
  assets: AssetInfo[]
  yearlyReturns: YearlyReturn[]
  drawdown: Drawdown | null
  benchmarks: BenchmarkSummary[]
  lookThrough: LookThrough | null
  // 포트폴리오의 소르티노·칼마(월별 시뮬레이션 값으로 계산)
  riskRatios: RiskRatios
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
