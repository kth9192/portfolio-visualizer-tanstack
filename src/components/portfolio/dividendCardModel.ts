import type { DividendYear } from '#/lib/finance/analysis'
import { twColor } from '#/lib/resource'
import { formatUsd } from '#/lib/utils'
import type { ApexOptions } from 'apexcharts'

// 배당률 표기(비율 0~1 → 소수 둘째 자리 %). 배당은 손익 방향이 아니라 부호를 붙이지 않는다
export const formatYield = (value: number) => `${(value * 100).toFixed(2)}%`

// 연도 라벨. 첫 해·마지막 해처럼 12개월이 안 되면 개월 수를 붙인다
export const dividendYearLabel = (row: DividendYear) =>
  row.months < 12 ? `${row.year} (${row.months}개월)` : row.year

// 축 눈금은 짧게: $850 / $1.2K
const formatAxisUsd = (value: number) =>
  value >= 1000 ? `$${(value / 1000).toFixed(1)}K` : `$${Math.round(value)}`

export function buildDividendOptions(years: DividendYear[]): ApexOptions {
  const description = `연도별 받은 배당 막대 차트. ${years
    .map(
      (row) =>
        `${dividendYearLabel(row)} ${formatUsd(row.amount)}(배당률 ${formatYield(row.yield)})`,
    )
    .join(', ')}.`
  return {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      zoom: { enabled: false },
      accessibility: { description },
    },
    colors: [twColor('chart-1')],
    plotOptions: { bar: { columnWidth: '60%', borderRadius: 2 } },
    stroke: { width: 0 },
    legend: { show: false },
    xaxis: {
      type: 'category',
      categories: years.map((row) => row.year),
      // 해가 많으면(10년 넘게) 첫 해와 5의 배수 해만 적어 라벨이 겹치지 않게 한다
      labels: {
        rotate: 0,
        formatter: (value: string) =>
          years.length <= 10 ||
          value === years[0]?.year ||
          Number(value) % 5 === 0
            ? value
            : '',
      },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      labels: { formatter: formatAxisUsd },
    },
    // 결과 차트와 같은 격자색(backtestingChartModel)
    grid: { borderColor: '#e2e2e7' },
    tooltip: {
      x: { show: true },
      y: {
        formatter: (value: number, opts?: { dataPointIndex: number }) => {
          const row = opts ? years.at(opts.dataPointIndex) : undefined
          if (!row) return formatUsd(value)
          const months = row.months < 12 ? ` · ${row.months}개월` : ''
          return `${formatUsd(row.amount)} · 배당률 ${formatYield(row.yield)}${months}`
        },
        title: { formatter: () => '받은 배당' },
      },
    },
  }
}
