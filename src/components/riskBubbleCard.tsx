import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { annualizedReturnAndRisk } from '#/lib/finance/metrics'
import { formatWeightPercent } from '#/components/home/portfolioPresetsModel'
import { readCssColor } from '#/components/home/benchmarkChartModel'
import { APEX_TOOLTIP_RESET_CLASS } from '#/components/backtesting/backtestingChartModel'
import { assetMonthlyReturns, buildMonthlyPriceMap } from '#/lib/finance/simulation'
import { twColor } from '#/lib/resource'
import { DIRECTION_TEXT_CLASS, directionOf, formatSignedPercent } from '#/lib/utils'
import { useMemo } from 'react'
import type { ApexOptions } from 'apexcharts'
import { ChevronDown } from 'lucide-react'
import BubbleChart from './chart/bubbleChart'
import SectionTitle from './sectionTitle'
import { Button } from './ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { CHART_TABLE_BOX_CLASS, CHART_TABLE_HEAD_CLASS } from './tableStyles'
import {
  buildAxisRange,
  buildBubbleDescription,
  buildBubblePoints,
  bubbleSize,
  bubbleTooltipHtml,
  formatRisk,
} from './riskBubbleModel'

const AREA_CLASS = 'h-80 md:h-96 w-full'

interface RiskBubbleCardProps {
  portfolioData: PortfolioDTO
  monthlyPortfolioData: EtfPriceMonthlyDTO[]
  // 저장 지표로 그리는 「내 포트폴리오」 점. 지표가 저장되지 않은 옛 포트폴리오면 null
  portfolioPoint: { cagr: number; volatility: number } | null
  periodText: string
  status: 'loading' | 'error' | 'ready'
  onRetry: () => void
}

function RiskBubbleCard({
  portfolioData,
  monthlyPortfolioData,
  portfolioPoint,
  periodText,
  status,
  onRetry,
}: RiskBubbleCardProps) {
  const points = useMemo(() => {
    const priceMap = buildMonthlyPriceMap(monthlyPortfolioData)
    const assets = portfolioData.assets.map((asset) => ({
      symbol: asset.symbol,
      weight: asset.weight,
      // 백테스트 지표와 같은 규칙(표본 표준편차 × √12, 실제 개월 수 기준 복리)
      ...annualizedReturnAndRisk(assetMonthlyReturns(priceMap, asset.symbol)),
    }))
    return buildBubblePoints(assets, portfolioPoint)
  }, [monthlyPortfolioData, portfolioData.assets, portfolioPoint])

  const options = useMemo<ApexOptions>(() => {
    const x = buildAxisRange(points.map((point) => point.annualizedRisk), false)
    const y = buildAxisRange(points.map((point) => point.annualizedReturn), true)
    return {
      chart: {
        type: 'bubble',
        toolbar: { show: false },
        zoom: { enabled: false },
        accessibility: { description: buildBubbleDescription(points) },
      },
      colors: points.map((point) => point.color),
      // 진한 채움 + 흰 테두리(겹친 버블을 나눈다). 글자색은 버블마다 대비로 고른다(pickLabelColor).
      // 버블 테두리는 stroke가 아니라 markers 설정을 따른다
      fill: { opacity: 1 },
      markers: { strokeColors: readCssColor('--card', twColor('white')), strokeWidth: 2 },
      xaxis: {
        type: 'numeric',
        title: { text: '변동성 (연간)' },
        min: x.min,
        max: x.max,
        tickAmount: x.tickAmount,
        labels: { formatter: (value) => `${Math.round(Number(value))}%` },
      },
      yaxis: {
        title: { text: '연환산 수익률' },
        min: y.min,
        max: y.max,
        tickAmount: y.tickAmount,
        labels: {
          formatter: (value) => {
            const rounded = Math.round(value)
            return `${rounded > 0 ? '+' : ''}${rounded}%`
          },
        },
      },
      legend: { show: true, position: 'top', horizontalAlign: 'left' },
      tooltip: { custom: ({ seriesIndex }) => bubbleTooltipHtml(points[seriesIndex]) },
      dataLabels: {
        enabled: true,
        // 계열마다 점이 하나다. Apex는 첫 점을 선 연결용으로 한 번 더 넘기므로(dataPointIndex 1) 그때는 비운다
        formatter: (_, opts) =>
          opts?.dataPointIndex === 0 ? (points[opts.seriesIndex]?.label ?? '') : '',
        style: {
          fontSize: '12px',
          fontWeight: 500,
          // distributed가 아니면 계열(버블) 순서로 고른다
          colors: points.map((point) => point.labelColor),
        },
      },
      grid: { borderColor: '#e2e2e7' },
      plotOptions: { bubble: { minBubbleRadius: 16 } },
    }
  }, [points])

  const series = points.map((point) => ({
    name: point.label,
    data: [{ x: point.annualizedRisk, y: point.annualizedReturn, z: bubbleSize(point.weight) }],
  }))

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="리스크-수익률"
        info={
          <>
            <p>가로는 변동성(연간), 세로는 연환산 수익률(CAGR)입니다. 버블이 클수록 비중이 큽니다.</p>
            {periodText && (
              <p className="text-muted-foreground">{periodText} 월별 수익률 기준입니다.</p>
            )}
          </>
        }
      />

      <div className={`${AREA_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`}>
        {status === 'loading' ? (
          <div
            role="status"
            className="h-full w-full rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
          >
            <span className="sr-only">수익률을 계산하는 중입니다</span>
          </div>
        ) : status === 'error' ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
          >
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold text-foreground">
                수익률 데이터를 불러오지 못했습니다
              </h3>
              <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
            </div>
            <Button size="sm" variant="outline" onClick={onRetry}>
              다시 시도
            </Button>
          </div>
        ) : monthlyPortfolioData.length === 0 ? (
          <div
            role="status"
            className="flex h-full items-center justify-center text-center text-muted-foreground"
          >
            공통으로 사용할 월별 가격 데이터가 없습니다.
          </div>
        ) : (
          <BubbleChart options={options} series={series} containerClass="h-full w-full" />
        )}
      </div>

      {status === 'ready' && monthlyPortfolioData.length > 0 && (
        <Collapsible className="flex flex-col gap-3">
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="self-start data-[state=open]:[&>svg]:rotate-180"
            >
              표로 보기
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Table containerProps={{ className: CHART_TABLE_BOX_CLASS }}>
              <TableHeader>
                <TableRow>
                  <TableHead className={CHART_TABLE_HEAD_CLASS}>종목</TableHead>
                  <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>비중</TableHead>
                  <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>
                    연환산 수익률
                  </TableHead>
                  <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>변동성</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {points.map((point) => (
                  <TableRow key={point.label}>
                    <TableHead scope="row" className="font-normal">
                      {point.label}
                    </TableHead>
                    <TableCell className="text-right tabular-nums">
                      {point.isPortfolio ? '-' : formatWeightPercent(point.weight)}
                    </TableCell>
                    {/* 수익률만 방향색. 변동성은 위험 크기라 MDD·샤프처럼 색을 쓰지 않는다 */}
                    <TableCell
                      className={`text-right tabular-nums ${DIRECTION_TEXT_CLASS[directionOf(formatSignedPercent(point.annualizedReturn))]}`}
                    >
                      {formatSignedPercent(point.annualizedReturn)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatRisk(point.annualizedRisk)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CollapsibleContent>
        </Collapsible>
      )}
    </section>
  )
}

export default RiskBubbleCard
