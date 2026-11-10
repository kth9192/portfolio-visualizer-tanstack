import {
  buildAriaDescription,
  buildTooltipHtml,
  buildTooltipRows,
  createSeriesItem,
  formatAxisPercent,
  formatPeriod,
  getSeriesLabel,
  readCssColor,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { formatPeriodMonths } from '#/lib/finance/metrics'
import { twColor } from '#/lib/resource'
import type { ApexOptions } from 'apexcharts'

// 백테스트 결과 차트의 계열. 색·선 모양·툴팁·표는 Home 벤치마크 차트와 같은 규칙을 쓴다
// (docs/design/backtesting.md H-3). 내 포트폴리오는 chart-1(앱 기본 파랑) 실선, 벤치마크는 SERIES_STYLES의 점선이다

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
    color: twColor('chart-1'),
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

// 차트·로딩·빈 상태가 같은 높이를 써서 전환할 때 아래가 밀리지 않는다(Home H-3와 같음)
export const RESULT_CHART_AREA_CLASS = 'h-96 md:h-[28rem] w-full'

// 누적 수익률 결과 차트 옵션. 백테스트 결과와 포트폴리오 상세가 같이 쓴다(docs/design/portfolio.md 결정 1)
export function buildResultChartOptions(series: ChartSeriesItem[]): ApexOptions {
  return {
    chart: {
      type: 'line',
      toolbar: { show: false },
      zoom: { enabled: false },
      accessibility: { description: buildAriaDescription(series) },
    },
    colors: series.map((item) => item.color),
    dataLabels: { enabled: false },
    stroke: {
      width: series.map((item) => item.width),
      dashArray: series.map((item) => item.dashArray),
      curve: 'straight',
    },
    xaxis: {
      type: 'datetime',
      labels: { datetimeUTC: true, format: 'yyyy-MM' },
    },
    yaxis: {
      forceNiceScale: true,
      labels: { formatter: formatAxisPercent },
      axisBorder: { show: true },
      axisTicks: { show: true },
    },
    annotations: {
      yaxis: [
        {
          y: 0,
          borderColor: readCssColor('--muted-foreground', twColor('gray-500')),
          borderWidth: 1,
          strokeDashArray: 0,
          opacity: 1,
        },
      ],
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'left',
      fontSize: '13px',
      itemMargin: { horizontal: 12, vertical: 4 },
      // 이름이 아니라 계열 종류로 꼬리표를 붙인다. ETF 상세의 VTI·QQQ 자신이나 이름이 VTI인 포트폴리오가
      // 벤치마크로 표시되지 않도록(툴팁·표와 같은 기준)
      formatter: (seriesName: string, opts?: { seriesIndex: number }) =>
        getSeriesLabel(seriesName, series[opts?.seriesIndex ?? -1]?.kind),
    },
    responsive: [
      {
        breakpoint: 640,
        options: {
          legend: {
            fontSize: '12px',
            itemMargin: { horizontal: 8, vertical: 4 },
          },
        },
      },
    ],
    tooltip: {
      enabled: true,
      shared: true,
      intersect: false,
      // 호버한 월(x)로 계열마다 값을 찾는다. dataPointIndex로 다른 계열을 읽으면 다른 달 값이 섞인다
      custom: ({ seriesIndex, dataPointIndex, w }) => {
        const hoveredMonth: number = w.globals.seriesX[seriesIndex][dataPointIndex]
        const collapsed = new Set<string>(
          (w.globals.collapsedSeriesIndices as number[]).map(
            (index) => w.config.series[index]?.name,
          ),
        )
        return buildTooltipHtml(hoveredMonth, buildTooltipRows(hoveredMonth, series, collapsed))
      },
    },
    grid: {
      borderColor: '#e2e2e7',
      row: { colors: ['transparent', 'transparent'], opacity: 0 },
    },
  }
}

// 차트 부제 두 줄. 기간은 CAGR과 같은 기준(시뮬레이션의 실제 개월 수)
export function buildResultChartSubtitle(
  points: PortfolioSimulationMonthData[],
  rebalanceFrequency: RebalanceFrequency,
): [string, string] {
  const firstMonth = points[0]?.yearMonth
  const lastMonth = points.at(-1)?.yearMonth
  const periodText =
    firstMonth && lastMonth
      ? `${formatPeriod(firstMonth, lastMonth)} (${formatPeriodMonths(
          Math.max(points.length - 1, 0),
        )}) · `
      : ''
  return [
    `${periodText}월별 누적 수익률(수정 종가, 배당 재투자 기준) · 시작 달을 0%로 둡니다`,
    `실선은 내 포트폴리오, 점선은 시장 벤치마크입니다. ${rebalanceFrequencyToKorean(rebalanceFrequency)} 리밸런싱 · 운용보수는 가격에 반영, 매매 수수료·세금 미반영`,
  ]
}
