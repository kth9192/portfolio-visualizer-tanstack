import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import { calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'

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

export interface BenchmarkSummary {
  symbol: string
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
}

export interface AnalysisContext {
  assets: AssetInfo[]
  yearlyReturns: YearlyReturn[]
  drawdown: Drawdown | null
  benchmarks: BenchmarkSummary[]
}

// 연도별 수익률: 그해 마지막 달 가치 / 직전 해 마지막 달 가치(첫 해는 시작 달 가치) - 1
export function yearlyReturns(points: PortfolioSimulationMonthData[]): YearlyReturn[] {
  const result: YearlyReturn[] = []
  let base = points[0]?.portfolioValue
  points.forEach((point, index) => {
    const year = point.yearMonth.slice(0, 4)
    const next = points[index + 1]
    if (next && next.yearMonth.startsWith(year)) return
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
    return [{ symbol, totalReturn, cagr, mdd, volatility }]
  })
}
