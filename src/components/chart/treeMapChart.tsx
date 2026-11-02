import type { ApexOptions } from 'apexcharts'
import ReactApexChart from 'react-apexcharts'
import { useMemo } from 'react'
import {
  DIRECTION_TEXT_CLASS,
  deepMerge,
  directionOf,
  formatSignedPercent,
  formatUsd,
  formatUsdCompact,
} from '#/lib/utils'
import { treemapLabel } from '#/components/market/marketChangeModel'

interface TreeMapChartProps {
  options?: ApexOptions
  series: ApexOptions['series']
  containerClass?: string
}

// 툴팁은 HTML 문자열이라 종목명을 이스케이프한다
const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

function TreeMapChart({ series, options }: TreeMapChartProps) {
  const chartOptions = useMemo(() => {
    const baseOptions: ApexOptions = {
      chart: {
        type: 'treemap',
        toolbar: {
          show: false,
        },
        animations: {
          enabled: true,
          speed: 400,
        },
      },
      dataLabels: {
        enabled: true,
        offsetX: 0,
        offsetY: 0,
        textAnchor: 'middle',
        style: {
          fontSize: '12px',
        },
        formatter: function (text: string | number, op: any): string[] {
          const meta = op.w.config.series[0].data[op.dataPointIndex]?.meta
          if (!meta) return [String(text)]
          return treemapLabel(String(text), meta.change, meta.share)
        },
      },
      tooltip: {
        custom: function ({ seriesIndex, dataPointIndex, w }) {
          const data = w.config.series[seriesIndex].data[dataPointIndex]
          const meta = data?.meta

          if (!meta) return ''

          const changeText = formatSignedPercent(meta.change)

          return `
          <div class="p-3 bg-card border border-border rounded-lg">
            <div class="font-bold text-lg mb-1">${escapeHtml(String(data.x))}</div>
            <div class="text-sm text-muted-foreground mb-2">${escapeHtml(meta.shortName ?? '')}</div>
            <div class="flex flex-col gap-1">
              <div class="flex justify-between gap-4">
                <span class="text-muted-foreground">현재가:</span>
                <span class="font-semibold tabular-nums">${formatUsd(meta.currentPrice)}</span>
              </div>
              <div class="flex justify-between gap-4">
                <span class="text-muted-foreground">변동:</span>
                <span class="font-semibold tabular-nums ${DIRECTION_TEXT_CLASS[directionOf(changeText)]}">${changeText}</span>
              </div>
              <div class="flex justify-between gap-4">
                <span class="text-muted-foreground">시가총액:</span>
                <span class="font-semibold tabular-nums">${formatUsdCompact(meta.marketCap)}</span>
              </div>
            </div>
          </div>
        `
        },
      },
      legend: {
        show: false,
      },
    }

    return deepMerge(baseOptions, options ?? {})
  }, [options])

  return (
    <ReactApexChart options={chartOptions} series={series} type="treemap" height={600} />
  )
}

export default TreeMapChart
