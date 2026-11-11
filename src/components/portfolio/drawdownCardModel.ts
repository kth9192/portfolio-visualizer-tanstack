import { buildResultChartOptions } from '#/components/backtesting/backtestingChartModel'
import {
  buildTooltipHtml,
  buildTooltipRows,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import { drawdownSeries } from '#/lib/finance/analysis'
import type { Drawdown } from '#/lib/finance/analysis'
import { formatSignedPercent } from '#/lib/utils'
import type { ApexOptions } from 'apexcharts'

// 낙폭 카드(docs/design/portfolio-analysis.md A-1). 계열은 누적 수익률 차트의 것을 그대로 받아
// 같은 색·선 모양으로 「고점 대비 하락률(%)」로 바꾼다

export function toDrawdownItems(series: ChartSeriesItem[]): ChartSeriesItem[] {
  return series.map((item) => {
    const depths = drawdownSeries(item.data.map((point) => 1 + point.y / 100))
    const data = item.data.map((point, index) => ({
      x: point.x,
      y: depths[index] * 100,
    }))
    return {
      ...item,
      data,
      valueByMonth: new Map(data.map((point) => [point.x, point.y])),
    }
  })
}

const monthIndex = (yearMonth: string) => {
  const [year, month] = yearMonth.split('-').map(Number)
  return year * 12 + month
}
const dotted = (yearMonth: string) => yearMonth.replace('-', '.')

// 요약 줄. 낙폭 숫자는 따로 돌려줘 하락 색을 입힌다
export function drawdownSummary(drawdown: Drawdown): {
  depthText: string
  periodText: string
} {
  const recovery = drawdown.recoveryMonth
    ? `${dotted(drawdown.recoveryMonth)} 회복(${
        monthIndex(drawdown.recoveryMonth) - monthIndex(drawdown.peakMonth)
      }개월)`
    : '아직 회복 전'
  return {
    depthText: formatSignedPercent(drawdown.depth * 100),
    periodText: `${dotted(drawdown.peakMonth)} 고점 → ${dotted(drawdown.troughMonth)} 저점 · ${recovery}`,
  }
}

// 0%가 맨 위, 최저값을 눈금 단위로 내린 값이 맨 아래. 눈금은 5%p(40% 넘게 빠지면 10%p, 버블 차트와 같은 규칙)
export function drawdownAxis(items: ChartSeriesItem[]): {
  min: number
  tickAmount: number
} {
  const lowest = Math.min(
    0,
    ...items.flatMap((item) => item.data.map((point) => point.y)),
  )
  const step = lowest < -40 ? 10 : 5
  const min = Math.min(-step, Math.floor(lowest / step) * step)
  return { min, tickAmount: -min / step }
}

export function buildDrawdownOptions(
  items: ChartSeriesItem[],
  description: string,
): ApexOptions {
  const base = buildResultChartOptions(items)
  return {
    ...base,
    chart: { ...base.chart, type: 'area', accessibility: { description } },
    // 포트폴리오만 영역을 칠한다. 벤치마크는 누적 차트처럼 선만 그린다
    fill: {
      type: 'solid',
      opacity: items.map((item) => (item.kind === 'portfolio' ? 0.15 : 0)),
    },
    yaxis: {
      ...base.yaxis,
      forceNiceScale: false,
      max: 0,
      ...drawdownAxis(items),
    },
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
        return buildTooltipHtml(
          hoveredMonth,
          buildTooltipRows(hoveredMonth, items, collapsed),
          '고점 대비 하락률 · 각 선의 그때까지 고점 기준',
        )
      },
    },
  }
}
