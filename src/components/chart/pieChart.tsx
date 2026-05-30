import type { ApexOptions } from 'apexcharts'
import { lazy, Suspense } from 'react'

const ReactApexChart = lazy(() => import('react-apexcharts'))

interface PieChartProps {
  options?: ApexOptions
  series: ApexOptions['series']
  containerClass?: string
}

function PieChart({ options, series, containerClass }: PieChartProps) {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse bg-gray-200 h-64 rounded">
          차트 로딩 중...
        </div>
      }
    >
      <ReactApexChart
        options={options}
        series={series}
        className={containerClass}
        type="pie"
        height="100%"
        width="100%"
      />
    </Suspense>
  )
}

export default PieChart
