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
        <div className="animate-pulse bg-gray-200 h-64 rounded">
          차트 로딩 중...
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
