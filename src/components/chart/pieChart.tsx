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
        <div
          role="status"
          className="h-64 rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
        >
          <span className="sr-only">차트를 불러오는 중입니다</span>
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
