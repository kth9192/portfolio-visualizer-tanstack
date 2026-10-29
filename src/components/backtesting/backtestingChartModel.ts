import { createSeriesItem } from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { twColor } from '#/lib/resource'

// 백테스트 결과 차트의 계열. 색·선 모양·툴팁·표는 Home 벤치마크 차트와 같은 규칙을 쓴다
// (docs/design/backtesting.md H-3). 내 포트폴리오는 sky-600 실선, 벤치마크는 SERIES_STYLES의 점선이다

export const PORTFOLIO_SERIES_KEY = 'my-portfolio'
export const DEFAULT_PORTFOLIO_LABEL = '내 포트폴리오'

interface BenchmarkRow {
  symbol: string
  year_month: string
  cumulative_value: number
}

const monthMs = (yearMonth: string) => new Date(`${yearMonth}-01`).getTime()

export function buildPortfolioSeriesItem(
  name: string,
  points: PortfolioSimulationMonthData[],
): ChartSeriesItem {
  const data = points.map((point) => ({
    x: monthMs(point.yearMonth),
    y: point.cumulativeReturnsPercent,
  }))
  return {
    key: PORTFOLIO_SERIES_KEY,
    name: name.trim() || DEFAULT_PORTFOLIO_LABEL,
    kind: 'portfolio',
    color: twColor('sky-600'),
    dashArray: 0,
    width: 2,
    hidden: false,
    swatch: 'solid',
    data,
    valueByMonth: new Map(data.map((point) => [point.x, point.y])),
  }
}

// 벤치마크는 포트폴리오 첫 달부터 마지막 달까지만 쓰고, 첫 달을 0%로 다시 맞춘다
export function buildBenchmarkSeriesItems(
  benchmarks: BenchmarkRow[],
  points: PortfolioSimulationMonthData[],
): ChartSeriesItem[] {
  const firstMonth = points[0]?.yearMonth
  const lastMonth = points.at(-1)?.yearMonth
  if (!firstMonth || !lastMonth) return []

  const symbols = Array.from(new Set(benchmarks.map((row) => row.symbol)))
  return symbols.map((symbol) => {
    const rows = benchmarks
      .filter(
        (row) =>
          row.symbol === symbol &&
          row.year_month >= firstMonth &&
          row.year_month <= lastMonth,
      )
      .sort((a, b) => a.year_month.localeCompare(b.year_month))
    const base = rows[0]?.cumulative_value
    const data =
      base && base > 0
        ? rows.map((row) => ({
            x: monthMs(row.year_month),
            y: ((row.cumulative_value - base) / base) * 100,
          }))
        : []
    return createSeriesItem(symbol, symbol, 'benchmark', data)
  })
}

// 저장할 시작일: 입력한 시작일이 아니라 실제 계산이 시작된 달(모든 종목에 가격이 있는 첫 달).
// 「최대」나 상장 전 기간이 섞이면 둘이 다르다(docs/design/backtesting.md 결정 2 후속)
export function getActualStartDate(
  points: PortfolioSimulationMonthData[],
  fallback: Date,
): Date {
  const first = points[0]?.yearMonth
  if (!first) return fallback
  const [year, month] = first.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

// 툴팁은 custom HTML이 자기 배경·테두리·둥근 모서리를 그린다. Apex 기본 상자(각진 배경)가 모서리 밖으로
// 비치지 않게 지운다. 차트를 감싼 요소의 className에 붙인다(Home benchmarkCharts와 같은 처리)
export const APEX_TOOLTIP_RESET_CLASS =
  '[&_.apexcharts-tooltip]:bg-transparent! [&_.apexcharts-tooltip]:border-0! [&_.apexcharts-tooltip]:shadow-none!'
