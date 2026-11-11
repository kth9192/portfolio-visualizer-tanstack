import {
  formatUtcMonth,
  getSeriesLabel,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'

// 쉼표·따옴표·줄바꿈이 있으면 따옴표로 감싼다(RFC 4180)
const csvCell = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value

// 누적 수익률 차트와 같은 값을 월별 행으로 낸다. 계열마다 한 열(퍼센트, 소수 둘째 자리),
// 그 달에 값이 없는 계열(시작이 늦은 벤치마크 등)은 빈 칸
export function buildResultCsv(series: ChartSeriesItem[]): string {
  const months = Array.from(
    new Set(series.flatMap((item) => item.data.map((point) => point.x))),
  ).sort((a, b) => a - b)
  const header = [
    '월',
    ...series.map(
      (item) => `${getSeriesLabel(item.name, item.kind)} 누적 수익률(%)`,
    ),
  ]
  const rows = months.map((month) => [
    formatUtcMonth(month),
    ...series.map((item) => {
      const value = item.valueByMonth.get(month)
      return value === undefined ? '' : value.toFixed(2)
    }),
  ])
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

// 파일 이름: 「이름_누적수익률_2023-10_2026-10.csv」. 파일 이름에 못 쓰는 문자는 _로 바꾼다
export function buildResultCsvFileName(series: ChartSeriesItem[]): string {
  const months = series.flatMap((item) => item.data.map((point) => point.x))
  const range = months.length
    ? `_${formatUtcMonth(Math.min(...months))}_${formatUtcMonth(Math.max(...months))}`
    : ''
  const name = (series[0]?.name ?? '').replace(/[\\/:*?"<>|]/g, '_').trim()
  return `${name || '결과'}_누적수익률${range}.csv`
}
