import { deepMerge } from '#/lib/utils'
import type { ApexOptions } from 'apexcharts'
import { lazy, Suspense, useMemo } from 'react'

const ReactApexChart = lazy(() => import('react-apexcharts'))

interface LineChartProps {
  options: ApexOptions
  series: ApexOptions['series']
  containerClass?: string
}

function LineChart({ options, series, containerClass }: LineChartProps) {
  const chartOptions = useMemo(() => {
    const baseOptions: ApexOptions = {
      chart: {
        type: 'line',
        height: '100%',
        toolbar: { show: true },
        fontFamily: "'Pretendard', sans-serif",
        zoom: {
          enabled: true,
        },
      },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
      legend: { show: true },
      theme: { mode: 'light' },
      xaxis: {
        type: 'datetime',
        tooltip: {
          enabled: false,
        },
      },
      tooltip: {
        enabled: true,
        x: {
          format: 'yyyy-MM-dd',
        },
      },
    }
    return deepMerge(baseOptions, options)
  }, [options])

  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="h-64 rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
        >
          <span className="sr-only">차트를 불러오는 중입니다</span>
        </div>
      }
    >
      <ReactApexChart
        options={chartOptions}
        series={series}
        className={containerClass}
        type="line"
        height="100%"
        width="100%"
      />
    </Suspense>
  )
}

export default LineChart
