'use client'

import LineChart from '#/components/chart/lineChart'
import {
  buildAriaDescription,
  buildTableRows,
  buildTooltipHtml,
  buildTooltipRows,
  formatAxisPercent,
  formatPeriod,
  formatUtcMonth,
  legendFormatter,
  readCssColor,
} from '#/components/home/benchmarkChartModel'
import BenchmarkReturnTable from '#/components/home/benchmarkReturnTable'
import { Button } from '#/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import {
  calculateMonthlyPortfolioMetrics,
  formatPeriodMonths,
} from '#/lib/finance/metrics'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import { twColor } from '#/lib/resource'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
  formatUsd,
} from '#/lib/utils'
import type { ApexOptions } from 'apexcharts'
import { ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import {
  buildBenchmarkSeriesItems,
  APEX_TOOLTIP_RESET_CLASS,
  buildPortfolioSeriesItem,
} from './backtestingChartModel'
import type { BacktestingResultStatus } from './backtestingResultModel'
import type { BacktestingRunInput } from './backtestingRunModel'

// 차트·로딩·빈 상태가 같은 높이를 써서 전환할 때 아래가 밀리지 않는다(Home H-3와 같음)
const CHART_AREA_CLASS = 'h-96 md:h-[28rem] w-full'
const CHART_CLASS = `${CHART_AREA_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`

interface PortfolioMetricsProps {
  portfolioSimulationData: PortfolioSimulationMonthData[]
  backtestingStatus: BacktestingResultStatus
  // 결과를 만든 실행 당시 입력. 기간·시작 금액·주기 표시는 지금 폼 값이 아니라 이것을 쓴다
  runInput: BacktestingRunInput | null
  // 실행 버튼을 누를 때마다 1씩 늘어난다(결과로 이동할 시점)
  runId: number
  isStale: boolean
  // 오류 카드의 「다시 시도」: 같은 실행 입력으로 다시 조회한다
  onRetry: () => void
}

function PortfolioMetrics({
  portfolioSimulationData,
  backtestingStatus,
  onRetry,
  runInput,
  runId,
  isStale,
}: PortfolioMetricsProps) {
  const backtestingLoading = backtestingStatus === 'loading'
  const hasResult = backtestingStatus === 'ready'

  const { control, setValue } = useFormContext<PortfolioCreateSchemaType>()

  const metricsRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // 실행 전에는 폼 값을 쓴다(결과가 없으므로 벤치마크 조회 범위로만 쓰인다)
  const formSetting = useWatch({ control, name: 'setting' })
  const formInitialAmount = useWatch({ control, name: 'initialAmount' })
  // 이름은 결과에 영향이 없어 실행 스냅샷에 없다. 범례에는 지금 입력한 이름을 쓴다
  const portfolioName = useWatch({ control, name: 'name' })
  const startDate = runInput?.setting.startDate ?? formSetting.startDate
  const endDate = runInput?.setting.endDate ?? formSetting.endDate
  const initialAmount = runInput?.initialAmount ?? formInitialAmount
  const rebalanceFrequency =
    runInput?.setting.rebalanceFrequency ?? formSetting.rebalanceFrequency

  const {
    data: benchmarks,
    isLoading: benchmarkLoading,
    isError: benchmarkError,
  } = useBenchmarks({ startDate, endDate })

  const scrollToMetrics = useCallback(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    metricsRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    // 키보드·스크린리더 사용자도 결과에서 이어 읽게 제목으로 포커스를 옮긴다(H-5)
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  const series = useMemo(() => {
    if (!hasResult) return []
    return [
      buildPortfolioSeriesItem(portfolioName, portfolioSimulationData),
      ...buildBenchmarkSeriesItems(benchmarks ?? [], portfolioSimulationData),
    ].filter((item) => item.data.length > 0)
  }, [benchmarks, hasResult, portfolioName, portfolioSimulationData])

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'line',
        toolbar: { show: false },
        zoom: { enabled: false },
        accessibility: { description: buildAriaDescription(series) },
      },
      colors: series.map((item) => item.color),
      dataLabels: { enabled: false },
      stroke: {
        width: series.map((item) => item.width),
        dashArray: series.map((item) => item.dashArray),
        curve: 'straight',
      },
      xaxis: {
        type: 'datetime',
        labels: { datetimeUTC: true, format: 'yyyy-MM' },
      },
      yaxis: {
        forceNiceScale: true,
        labels: { formatter: formatAxisPercent },
        axisBorder: { show: true },
        axisTicks: { show: true },
      },
      annotations: {
        yaxis: [
          {
            y: 0,
            borderColor: readCssColor(
              '--muted-foreground',
              twColor('gray-500'),
            ),
            borderWidth: 1,
            strokeDashArray: 0,
            opacity: 1,
          },
        ],
      },
      legend: {
        show: true,
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '13px',
        itemMargin: { horizontal: 12, vertical: 4 },
        formatter: legendFormatter,
      },
      responsive: [
        {
          breakpoint: 640,
          options: {
            legend: {
              fontSize: '12px',
              itemMargin: { horizontal: 8, vertical: 4 },
            },
          },
        },
      ],
      tooltip: {
        enabled: true,
        shared: true,
        intersect: false,
        // 호버한 월(x)로 계열마다 값을 찾는다. dataPointIndex로 다른 계열을 읽으면 다른 달 값이 섞인다
        custom: ({ seriesIndex, dataPointIndex, w }) => {
          const monthMs: number = w.globals.seriesX[seriesIndex][dataPointIndex]
          const collapsed = new Set<string>(
            (w.globals.collapsedSeriesIndices as number[]).map(
              (index) => w.config.series[index]?.name,
            ),
          )
          return buildTooltipHtml(
            monthMs,
            buildTooltipRows(monthMs, series, collapsed),
          )
        },
      },
      grid: {
        borderColor: '#e2e2e7',
        row: { colors: ['transparent', 'transparent'], opacity: 0 },
      },
    }),
    [series],
  )

  const apexSeries = useMemo(
    () => series.map((item) => ({ name: item.name, data: item.data })),
    [series],
  )

  // 성과지표 계산
  const metrics = useMemo(() => {
    if (!hasResult || portfolioSimulationData.length === 0) {
      return {
        totalReturn: 0,
        cagr: 0,
        mdd: 0,
        volatility: 0,
        sharpRatio: 0,
        finalAmount: initialAmount,
      }
    }

    const totalReturn =
      (portfolioSimulationData.at(-1)?.cumulativeReturn ?? 0) * 100
    const finalAmount =
      portfolioSimulationData.at(-1)?.portfolioValue || initialAmount

    // CAGR·MDD·변동성·샤프는 월간 시뮬레이션의 누적 배율로 계산한다(src/lib/finance/metrics.ts).
    // 이전에는 월간 값에 √252를 곱했고, CAGR 기간을 연 단위로 내림했다(docs/done.md 「lib 정리·데이터 결함 수정」)
    const { cagr, mdd, volatility, sharpRatio } =
      calculateMonthlyPortfolioMetrics(
        portfolioSimulationData.map((item) => 1 + item.cumulativeReturn),
      )

    setValue('metrics', {
      totalReturn,
      cagr,
      mdd,
      volatility,
      sharpRatio,
      finalAmount,
    })

    return { totalReturn, cagr, mdd, volatility, sharpRatio, finalAmount }
  }, [portfolioSimulationData, initialAmount, setValue, hasResult])

  // 표시 문자열(퍼센트 단위). 색은 이 문자열의 부호로 정한다
  const totalReturnText = formatSignedPercent(metrics.totalReturn)
  const cagrText = formatSignedPercent(metrics.cagr * 100)
  const mddText = formatSignedPercent(metrics.mdd * 100)

  // 실행 버튼을 누른 뒤 결과가 나오면(조회가 끝나거나 캐시로 바로 나오면) 한 번만 결과로 이동한다.
  // 첫 진입·입력 변경으로는 움직이지 않는다(docs/design/backtesting.md H-5)
  const scrolledRunIdRef = useRef(runId)
  useEffect(() => {
    if (backtestingLoading || scrolledRunIdRef.current === runId) return
    scrolledRunIdRef.current = runId

    const frameId = requestAnimationFrame(scrollToMetrics)
    return () => cancelAnimationFrame(frameId)
  }, [backtestingLoading, runId, scrollToMetrics])

  const firstMonth = portfolioSimulationData[0]?.yearMonth
  const lastMonth = portfolioSimulationData.at(-1)?.yearMonth
  // CAGR과 같은 기준(시뮬레이션의 실제 개월 수)
  const periodText =
    firstMonth && lastMonth
      ? `${formatPeriod(firstMonth, lastMonth)} (${formatPeriodMonths(
          Math.max(portfolioSimulationData.length - 1, 0),
        )})`
      : ''
  const tableRows = buildTableRows(series)
  const tableLastMonth = series.length
    ? formatUtcMonth(Math.max(...series.map((item) => item.data.at(-1)!.x)))
    : undefined

  return (
    <div ref={metricsRef} className="flex flex-col gap-6 mb-4 scroll-mt-6">
      {/* 결과는 실행 당시 입력 그대로다. 입력이 바뀌면 결과 위에서 알린다(결정 13-b) */}
      {isStale && backtestingStatus !== 'idle' && (
        <p
          role="status"
          className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-destructive"
        >
          입력이 바뀌었습니다. 아래 결과는 이전 실행 기준입니다. 다시
          실행하세요.
        </p>
      )}
      {/* 실행 뒤 결과가 나오면 스크린리더에 알린다. 실행 전(runId 0)에는 비워 둔다 */}
      <p aria-live="polite" className="sr-only">
        {hasResult && runId > 0 ? '백테스트 결과가 표시되었습니다' : ''}
      </p>

      <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
        {hasResult && (
          <div className="flex flex-col gap-1">
            <h2
              ref={titleRef}
              tabIndex={-1}
              className="text-lg font-medium tracking-tight outline-none"
            >
              누적 수익률
            </h2>
            <p className="text-sm text-muted-foreground">
              {periodText} · 월별 누적 수익률(수정 종가, 배당 재투자 기준) ·
              시작 달을 0%로 둡니다
            </p>
            <p className="text-sm text-muted-foreground">
              실선은 내 포트폴리오, 점선은 시장 벤치마크입니다.{' '}
              {rebalanceFrequencyToKorean(rebalanceFrequency)} 리밸런싱 ·
              수수료·세금 미반영
            </p>
          </div>
        )}

        <div className={CHART_CLASS}>
          {backtestingLoading ? (
            // 결과 차트와 같은 높이로 자리를 잡아 결과가 뜰 때 아래가 밀리지 않게 한다(H-5)
            <div
              role="status"
              className="h-full w-full rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
            >
              <span className="sr-only">백테스트 계산 중입니다</span>
            </div>
          ) : backtestingStatus === 'error' ? (
            // Home 비교 차트의 오류 카드와 같은 형식(M-5)
            <div
              role="alert"
              className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
            >
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold text-foreground">
                  백테스트를 실행하지 못했습니다
                </h3>
                <p className="text-sm text-muted-foreground">
                  잠시 후 다시 시도해 주세요.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={onRetry}>
                다시 시도
              </Button>
            </div>
          ) : backtestingStatus === 'empty' ? (
            <div
              role="status"
              className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground"
            >
              <p>
                선택한 종목과 기간에 공통으로 사용할 월별 가격 데이터가
                없습니다.
              </p>
              <p className="text-sm">
                종목이나 기간을 변경한 뒤 다시 실행해 주세요.
              </p>
            </div>
          ) : backtestingStatus === 'insufficient' ? (
            <div
              role="status"
              className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground"
            >
              <p>분석할 월별 가격 데이터가 부족합니다.</p>
              <p className="text-sm">
                수익률 계산에는 서로 다른 두 달의 월별 가격이 필요합니다. 기간을
                늘려 다시 실행해 주세요.
              </p>
            </div>
          ) : !hasResult ? (
            <div className="flex h-full items-center justify-center rounded-xl border-2 border-dashed border-border p-6 text-center text-muted-foreground">
              백테스트 결과가 표시됩니다.
            </div>
          ) : (
            <LineChart
              // 벤치마크가 늦게 도착해 계열 구성이 바뀌면 차트를 새로 만든다
              key={series.map((item) => item.key).join(',')}
              options={options}
              series={apexSeries}
              containerClass="w-full h-full"
            />
          )}
        </div>

        {hasResult && benchmarkLoading && (
          <p className="text-sm text-muted-foreground">
            벤치마크를 불러오는 중입니다.
          </p>
        )}
        {/* 벤치마크를 받지 못하면 포트폴리오 선만 그려지므로 알린다 */}
        {hasResult && benchmarkError && (
          <p role="alert" className="text-sm text-red-700">
            벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.
          </p>
        )}

        {hasResult && (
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
              <BenchmarkReturnTable
                rows={tableRows}
                lastMonth={tableLastMonth}
              />
            </CollapsibleContent>
          </Collapsible>
        )}
      </section>

      {hasResult && (
        <section className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-medium tracking-tight mb-4">성과 지표</h2>

          {/* 6개(3열×2행). 시작 금액은 최종 금액의 부제, 분석 기간은 차트 부제로 옮겼다(결정 11) */}
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <MetricTile
              name="누적 수익률"
              description="시작 금액 대비 마지막 달까지의 수익률"
              value={totalReturnText}
              valueClass={DIRECTION_TEXT_CLASS[directionOf(totalReturnText)]}
            />
            {/* MDD는 손실 신호가 아니라 위험 크기라 방향 색을 쓰지 않는다(결정 10) */}
            <MetricTile
              name="MDD (최대 낙폭)"
              description="고점에서 가장 크게 떨어진 비율"
              value={mddText}
            />
            <MetricTile
              name="CAGR (연평균 성장률)"
              description="복리로 환산한 연평균 수익률"
              value={cagrText}
              valueClass={DIRECTION_TEXT_CLASS[directionOf(cagrText)]}
            />
            <MetricTile
              name="최종 금액"
              description={`시작 ${formatUsd(initialAmount)}`}
              value={formatUsd(metrics.finalAmount)}
            />
            <MetricTile
              name="변동성 (연간)"
              description="월 수익률의 변동을 연 단위로 환산"
              value={`${(metrics.volatility * 100).toFixed(2)}%`}
            />
            {/* 등급성 지표에는 상승·하락 색을 쓰지 않는다(docs/research.md 스타일 시스템) */}
            <MetricTile
              name="샤프 비율"
              description="CAGR ÷ 변동성 (무위험 수익률 0 기준)"
              value={metrics.sharpRatio.toFixed(3)}
            />
          </dl>
        </section>
      )}
    </div>
  )
}

function MetricTile({
  name,
  description,
  value,
  valueClass = 'text-foreground',
}: {
  name: string
  description: string
  value: string
  valueClass?: string
}) {
  return (
    <div className="flex flex-col gap-1 p-4 bg-muted rounded-xl">
      <dt className="text-sm font-medium text-muted-foreground">{name}</dt>
      <dd className={twMerge('text-lg font-medium', valueClass)}>{value}</dd>
      <dd className="text-xs text-muted-foreground">{description}</dd>
    </div>
  )
}

export default PortfolioMetrics
