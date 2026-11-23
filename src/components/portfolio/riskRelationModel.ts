import {
  formatUtcMonth,
  getSeriesLabel,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import {
  alignReturns,
  correlation,
  marketSensitivity,
  toMonthlyReturns,
} from '#/lib/finance/analysis'
import type { MarketSensitivity, MonthlyReturns } from '#/lib/finance/analysis'

// 3차 분석(시장 민감도·상관관계)이 쓰는 월 수익률 계열. 모두 누적 수익률 차트와 같은 기간이다

export interface NamedReturns {
  label: string
  returns: MonthlyReturns
}

// 포트폴리오(또는 ETF 하나) 월 수익률. 첫 달은 매수한 달이라 빠진다
export const portfolioReturns = (
  points: PortfolioSimulationMonthData[],
): MonthlyReturns =>
  toMonthlyReturns(
    points.map((point) => ({
      yearMonth: point.yearMonth,
      value: point.performanceValue ?? point.portfolioValue,
    })),
  )

// 차트 계열(누적 %)을 월 수익률로. 벤치마크는 차트와 같은 첫 달 기준이다
export const seriesReturns = (item: ChartSeriesItem): MonthlyReturns =>
  toMonthlyReturns(
    item.data.map((point) => ({
      yearMonth: formatUtcMonth(point.x),
      value: 1 + point.y / 100,
    })),
  )

export const benchmarkReturns = (series: ChartSeriesItem[]): NamedReturns[] =>
  series
    .filter((item) => item.kind === 'benchmark')
    .map((item) => ({
      label: getSeriesLabel(item.name, item.kind),
      returns: seriesReturns(item),
    }))

// 종목별 월 수익률(수정 종가, 배당 재투자). 기간은 firstMonth~lastMonth
export function assetReturns(
  prices: readonly { symbol: string; year_month: string; adj_close: number }[],
  symbols: readonly string[],
  firstMonth: string,
  lastMonth: string,
): NamedReturns[] {
  return symbols.map((symbol) => ({
    label: symbol,
    returns: toMonthlyReturns(
      prices
        .filter(
          (row) =>
            row.symbol === symbol &&
            row.year_month >= firstMonth &&
            row.year_month <= lastMonth,
        )
        .sort((a, b) => a.year_month.localeCompare(b.year_month))
        .map((row) => ({ yearMonth: row.year_month, value: row.adj_close })),
    ),
  }))
}

export interface SensitivityRow {
  label: string
  result: MarketSensitivity | null
}

export const sensitivityRows = (
  portfolio: MonthlyReturns,
  benchmarks: NamedReturns[],
): SensitivityRow[] =>
  benchmarks.map((benchmark) => ({
    label: benchmark.label,
    result: marketSensitivity(portfolio, benchmark.returns),
  }))

// 행렬 칸 값(대각선은 1). 계산할 수 없으면 null
export const correlationMatrix = (items: NamedReturns[]): (number | null)[][] =>
  items.map((row, i) =>
    items.map((column, j) =>
      i === j ? 1 : correlation(...alignReturns(row.returns, column.returns)),
    ),
  )

// 상관 칸 배경. 상관은 손익 방향이 아니라 상승·하락색을 쓰지 않고 primary 농도 3단계로 둔다
export function correlationCellClass(value: number | null): string {
  if (value === null) return 'text-muted-foreground'
  if (value >= 0.7) return 'bg-primary/25 text-foreground'
  if (value >= 0.4) return 'bg-primary/10 text-foreground'
  return 'text-foreground'
}

export const formatCorrelation = (value: number | null) =>
  value === null ? '—' : value.toFixed(2)
