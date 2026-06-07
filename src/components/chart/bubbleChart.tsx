import type { ApexOptions } from 'apexcharts'
import React, { lazy } from 'react'

const ReactApexChart = lazy(() => import('react-apexcharts'))

interface BubbleChartProps {
  options?: ApexOptions
  series: ApexOptions['series']
  containerClass?: string
}

function BubbleChart({ options, series, containerClass }: BubbleChartProps) {
  return (
    <ReactApexChart
      options={options}
      series={series}
      className={containerClass}
      type="bubble"
      height="100%"
      width="100%"
    />
  )
}

export default BubbleChart
