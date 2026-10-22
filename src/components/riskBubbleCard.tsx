import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { annualizedReturnAndRisk } from '#/lib/finance/metrics'
import {
  assetMonthlyReturns,
  buildMonthlyPriceMap,
} from '#/lib/finance/simulation'
import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import BubbleChart from './chart/bubbleChart'
import { Activity } from 'lucide-react'
import type { ApexOptions } from 'apexcharts'

interface RiskBubbleCardProps {
  portfolioData: PortfolioDTO
  monthlyPortfolioData: EtfPriceMonthlyDTO[]
}

function RiskBubbleCard({
  portfolioData,
  monthlyPortfolioData,
}: RiskBubbleCardProps) {
  const priceMap = useMemo(() => {
    return buildMonthlyPriceMap(monthlyPortfolioData)
  }, [monthlyPortfolioData])

  const { etfRisks, chartOptions } = useMemo(() => {
    const etfRisks = portfolioData.assets.map((data) => {
      // 백테스트 지표와 같은 규칙(표본 표준편차 × √12, 실제 개월 수 기준 복리)
      const { annualizedReturn, annualizedRisk } = annualizedReturnAndRisk(
        assetMonthlyReturns(priceMap, data.symbol),
      )

      return {
        symbol: data.symbol,
        annualizedReturn,
        annualizedRisk,
        weight: data.weight,
      }
    })

    const xValues = etfRisks.map((e) => e.annualizedRisk)
    const yValues = etfRisks.map((e) => e.annualizedReturn)
    const xPadding = (Math.max(...xValues) - Math.min(...xValues)) * 0.5
    const yPadding = (Math.max(...yValues) - Math.min(...yValues)) * 0.5

    const chartOptions: ApexOptions = {
      chart: {
        type: 'bubble',
      },
      xaxis: {
        title: { text: '변동성 (위험도, %)' },
        labels: { formatter: (val) => `${Number(val).toFixed(2)}%` },
        min: Math.max(0, Math.min(...xValues) - xPadding),
        max: Math.max(...xValues) + xPadding,
      },
      yaxis: {
        title: { text: '연환산 수익률 (%)' },
        labels: { formatter: (val) => `${Number(val).toFixed(2)}%` },
        min: Math.max(0, Math.min(...yValues) - yPadding),
        max: Math.max(...yValues) + yPadding,
      },
      tooltip: {
        custom: ({ seriesIndex }) => {
          const etf = etfRisks[seriesIndex]
          return `
          <div class="p-3">
            <p class="font-bold">${etf.symbol}</p>
            <p>수익률: ${etf.annualizedReturn.toFixed(2)}%</p>
            <p>변동성: ${etf.annualizedRisk.toFixed(2)}%</p>
            <p>비중: ${etf.weight}%</p>
          </div>
        `
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (_, opts) => etfRisks[opts?.seriesIndex ?? 0]?.symbol ?? '',
        style: { fontSize: '11px' },
      },
      fill: { opacity: 0.8 },
      plotOptions: {
        bubble: {
          minBubbleRadius: 20,
        },
      },
    }

    return { etfRisks, chartOptions }
  }, [priceMap, portfolioData.assets])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">리스크-수익률</CardTitle>
        <Activity className="h-5 w-5 text-orange-600" />
      </CardHeader>
      <CardContent className="min-h-100">
        <BubbleChart
          options={chartOptions}
          series={etfRisks.map((data) => {
            return {
              name: data.symbol,
              data: [
                {
                  x: data.annualizedRisk,
                  y: data.annualizedReturn,
                  z: Math.sqrt(Math.sqrt(data.weight)),
                },
              ],
            }
          })}
        />
      </CardContent>
    </Card>
  )
}

export default RiskBubbleCard
