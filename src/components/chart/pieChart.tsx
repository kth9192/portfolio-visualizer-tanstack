import type { ApexOptions } from 'apexcharts'
import { lazy, Suspense } from 'react'
import { twMerge } from 'tailwind-merge'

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
          // 로드 후 차트와 같은 높이(containerClass)로 자리를 잡아 차트가 뜰 때 레이아웃이 밀리지 않게 한다
          className={twMerge(
            'h-64 rounded-lg bg-muted animate-pulse motion-reduce:animate-none',
            containerClass,
          )}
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
