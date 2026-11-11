import { buildResultChartOptions } from '#/components/backtesting/backtestingChartModel'
import {
  buildTooltipHtml,
  buildTooltipRows,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import { rollingStats } from '#/lib/finance/analysis'
import type { ApexOptions } from 'apexcharts'

// 롤링 카드. 낙폭 카드처럼 누적 수익률 차트의 계열을 받아 같은 색·선 모양으로 바꾼다

export type RollingMetric = 'return' | 'volatility'

export const ROLLING_WINDOWS = [12, 36] as const
export type RollingWindow = (typeof ROLLING_WINDOWS)[number]

// 창을 고를 수 있는 최소 기간(개월). 롤링 점이 1년치(12개)는 있어야 선으로 읽힌다
export const minMonthsFor = (span: RollingWindow) => span + 12

// 계열마다 창이 끝나는 달의 롤링 값(%). 창이 차기 전 달은 없다
export function toRollingItems(
  series: ChartSeriesItem[],
  span: RollingWindow,
  metric: RollingMetric,
): ChartSeriesItem[] {
  return series
    .map((item) => {
      const stats = rollingStats(
        item.data.map((point) => 1 + point.y / 100),
        span,
      )
      const data = stats.map((stat) => ({
        x: item.data[stat.index].x,
        y: stat[metric] * 100,
      }))
      return {
        ...item,
        data,
        valueByMonth: new Map(data.map((point) => [point.x, point.y])),
      }
    })
    .filter((item) => item.data.length > 0)
}

const formatVolatilityPercent = (value: number | undefined) =>
  value === undefined || !Number.isFinite(value) ? '-' : `${value.toFixed(2)}%`

export function buildRollingOptions(
  items: ChartSeriesItem[],
  span: RollingWindow,
  metric: RollingMetric,
): ApexOptions {
  const base = buildResultChartOptions(items)
  const label = metric === 'return' ? '연환산 수익률' : '연환산 변동성'
  const caption = `직전 ${span}개월 ${label}`
  return {
    ...base,
    chart: {
      ...base.chart,
      accessibility: {
        description: `${caption} 선 차트. 달마다 그 달까지 ${span}개월 동안의 값입니다.`,
      },
    },
    // 변동성은 0 아래가 없어 0% 기준선과 부호를 쓰지 않는다
    ...(metric === 'volatility' && {
      annotations: {},
      yaxis: {
        ...base.yaxis,
        min: 0,
        labels: { formatter: (value: number) => `${Math.round(value)}%` },
      },
    }),
    tooltip: {
      ...base.tooltip,
      custom: ({ seriesIndex, dataPointIndex, w }) => {
        const hoveredMonth: number =
          w.globals.seriesX[seriesIndex][dataPointIndex]
        const collapsed = new Set<string>(
          (w.globals.collapsedSeriesIndices as number[]).map(
            (index) => w.config.series[index]?.name,
          ),
        )
        const rows = buildTooltipRows(hoveredMonth, items, collapsed)
        return buildTooltipHtml(
          hoveredMonth,
          metric === 'volatility'
            ? rows.map((row) => ({
                ...row,
                valueText: formatVolatilityPercent(row.value),
              }))
            : rows,
          caption,
        )
      },
    },
  }
}
