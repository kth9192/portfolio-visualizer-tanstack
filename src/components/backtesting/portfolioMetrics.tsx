'use client'

import LineChart from '#/components/chart/lineChart'
import { describeReturnLineChart } from '#/components/chart/lineChartDescription'
import CustomTooltip from '#/components/tooltip/customTooltip'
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
import type { ApexAxisChartSeries, ApexNonAxisChartSeries } from 'apexcharts'
import { differenceInYears, format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { InfoIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import type { BacktestingResultStatus } from './backtestingResultModel'
import type { BacktestingRunInput } from './backtestingRunModel'

interface PortfolioMetricsProps {
  portfolioSimulationData: PortfolioSimulationMonthData[]
  chartSeries: Array<{
    name: string
    data: Array<{ x: number; y: number }>
  }>
  backtestingStatus: BacktestingResultStatus
  // 결과를 만든 실행 당시 입력. 기간·시작 금액 표시는 지금 폼 값이 아니라 이것을 쓴다
  runInput: BacktestingRunInput | null
  // 실행 버튼을 누를 때마다 1씩 늘어난다(결과로 이동할 시점)
  runId: number
  isStale: boolean
}

function PortfolioMetrics({
  portfolioSimulationData,
  chartSeries,
  backtestingStatus,
  runInput,
  runId,
  isStale,
}: PortfolioMetricsProps) {
  const backtestingLoading = backtestingStatus === 'loading'
  const hasResult = backtestingStatus === 'ready'
  // const { setting, initialAmount } = usePortfolioStore();

  const { control, setValue } = useFormContext<PortfolioCreateSchemaType>()

  const metricsRef = useRef<HTMLDivElement>(null)
  // const monthlyPortfolioData = useExtractMonthlyFromPortfolio(portfolioSimulationData);

  // 실행 전에는 폼 값을 쓴다(결과가 없으므로 벤치마크 조회 범위로만 쓰인다)
  const formSetting = useWatch({ control, name: 'setting' })
  const formInitialAmount = useWatch({ control, name: 'initialAmount' })
  const startDateWatch = runInput?.setting.startDate ?? formSetting.startDate
  const endDateWatch = runInput?.setting.endDate ?? formSetting.endDate
  const initialAmountWatch = runInput?.initialAmount ?? formInitialAmount

  const { data: benchmarks, isError: benchmarkError } = useBenchmarks({
    startDate: startDateWatch,
    endDate: endDateWatch,
  })

  const scrollToMetrics = useCallback(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    metricsRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [])

  // 시뮬레이션 데이터와 벤치마크 데이터 통합
  const reworkChartSeries = useMemo<
    ApexAxisChartSeries | ApexNonAxisChartSeries | undefined
  >(() => {
    // 벤치마크가 없다면 필요없음
    if (!benchmarks?.length) {
      return chartSeries
    }

    const portfolioFirstMonth = portfolioSimulationData[0]?.yearMonth
    const startDate = new Date(startDateWatch)
    const endDate = new Date(endDateWatch)

    // 벤치마크 데이터 필터링 및 정제
    const filteredBenchmarks = benchmarks.filter((benchmark) => {
      const [year, month] = benchmark.year_month.split('-').map(Number)

      const startYear = startDate.getFullYear()
      const startMonth = startDate.getMonth() + 1
      const endYear = endDate.getFullYear()
      const endMonth = endDate.getMonth() + 1

      // 년월 숫자로 비교 (예: 202112)
      const dataYearMonth = year * 100 + month
      const startYearMonth = startYear * 100 + startMonth
      const endYearMonth = endYear * 100 + endMonth

      return dataYearMonth >= startYearMonth && dataYearMonth <= endYearMonth
    })

    // 포트폴리오 월 차트 데이터
    const portfolioMonthlySeries = {
      name: 'Portfolio',
      data: portfolioSimulationData.map((data) => ({
        x: new Date(data.yearMonth).getTime(),
        y: data.cumulativeReturnsPercent,
      })),
    }

    const symbols = Array.from(
      new Set(filteredBenchmarks.map((benchmark) => benchmark.symbol)),
    )

    // 벤치마크 월 차트 데이터
    const benchmarkSeries = symbols.map((symbol) => {
      // 시간순으로 벤치마크 심볼과 일치하는 데이터만 필터링
      const symbolData = filteredBenchmarks
        .filter((benchmark) => benchmark.symbol === symbol)
        .sort((a, b) => a.year_month.localeCompare(b.year_month))

      // ✅ 포트폴리오 시작 달과 동일한 달의 cumulative_value를 baseValue로
      const relevantData = symbolData.filter(
        (d) => d.year_month >= portfolioFirstMonth,
      )

      const baseValue = relevantData[0]?.cumulative_value ?? 100

      return {
        name: `${symbol} (벤치마크)`,
        data: symbolData
          .filter((d) => d.year_month >= portfolioFirstMonth)
          .map((data) => {
            return {
              x: new Date(data.year_month).getTime(),
              // 첫 번째 값을 0%로 정규화
              y: ((data.cumulative_value - baseValue) / baseValue) * 100,
            }
          }),
      }
    })

    return [portfolioMonthlySeries, ...benchmarkSeries]
  }, [
    chartSeries,
    benchmarks,
    startDateWatch,
    endDateWatch,
    portfolioSimulationData,
  ])

  // 성과지표 계산
  const metrics = useMemo(() => {
    if (!hasResult || !chartSeries[0]?.data.length) {
      return {
        totalReturn: 0,
        cagr: 0,
        mdd: 0,
        volatility: 0,
        sharpRatio: 0,
        finalAmount: initialAmountWatch,
      }
    }

    // 누적 수익률 계산
    const cumulativeReturn = portfolioSimulationData.map(
      (item) => item.cumulativeReturn,
    )
    const totalReturn = cumulativeReturn[cumulativeReturn.length - 1] * 100

    // 최종 포트폴리오 가치
    const finalAmount =
      portfolioSimulationData[portfolioSimulationData.length - 1]
        ?.portfolioValue || initialAmountWatch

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

    return {
      totalReturn,
      cagr,
      mdd,
      volatility,
      sharpRatio,
      finalAmount,
    }
  }, [
    portfolioSimulationData,
    chartSeries,
    startDateWatch,
    endDateWatch,
    initialAmountWatch,
    setValue,
    hasResult,
  ])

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
      {/* 벤치마크를 받지 못하면 포트폴리오 선만 그려지므로 알린다 */}
      {benchmarkError && hasResult && (
        <p role="alert" className="text-sm text-destructive">
          벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.
        </p>
      )}
      <div className="flex justify-center items-center bg-card rounded-xl border border-border p-6">
        {backtestingLoading ? (
          // 결과 차트와 비슷한 높이로 자리를 잡아 결과가 뜰 때 아래가 밀리지 않게 한다(H-5)
          <div
            role="status"
            className="h-96 md:h-[28rem] w-full rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
          >
            <span className="sr-only">백테스트 계산 중입니다</span>
          </div>
        ) : backtestingStatus === 'error' ? (
          <p className="text-destructive text-sm">
            백테스트 중 오류가 발생했습니다
          </p>
        ) : backtestingStatus === 'empty' ? (
          <div
            role="status"
            className="w-full space-y-2 text-center text-muted-foreground"
          >
            <p>
              선택한 종목과 기간에 공통으로 사용할 월별 가격 데이터가 없습니다.
            </p>
            <p className="text-sm">
              종목이나 기간을 변경한 뒤 다시 실행해 주세요.
            </p>
          </div>
        ) : backtestingStatus === 'insufficient' ? (
          <div
            role="status"
            className="w-full space-y-2 text-center text-muted-foreground"
          >
            <p>분석할 월별 가격 데이터가 부족합니다.</p>
            <p className="text-sm">
              수익률 계산에는 서로 다른 두 달의 월별 가격이 필요합니다. 기간을
              늘려 다시 실행해 주세요.
            </p>
          </div>
        ) : !hasResult ? (
          <div className="w-full text-center border-2 border-dashed border-border rounded-xl p-6 mx-auto text-muted-foreground">
            백테스트 결과가 표시됩니다.
          </div>
        ) : (
          <LineChart
            options={{
              chart: {
                height: 400,
                type: 'line',
                toolbar: {
                  show: true,
                },
                // 스크린리더용 요약(Home 벤치마크 차트와 같은 규칙)
                accessibility: {
                  description: describeReturnLineChart(
                    '백테스트 누적 수익률',
                    reworkChartSeries,
                  ),
                },
              },
              colors: [
                twColor('red-500'),
                twColor('blue-600'),
                twColor('green-500'),
              ],
              dataLabels: {
                enabled: false,
              },
              xaxis: {
                type: 'datetime',
                labels: {
                  datetimeUTC: false,
                  format:
                    differenceInYears(endDateWatch, startDateWatch) >= 2
                      ? 'yy-MM'
                      : 'yyyy-MM-dd',
                },
              },
              yaxis: {
                title: {
                  text: '누적 수익률 (%)',
                },
                labels: {
                  formatter: (value) => `${value.toFixed(2)}%`,
                },
              },
              tooltip: {
                enabled: true,
                shared: true,
                intersect: false,
                followCursor: true,
                x: {
                  format: 'yyyy-MM',
                },
                custom: function ({ series, dataPointIndex, w }) {
                  const date = format(
                    new Date(w.globals.seriesX[0][dataPointIndex]),
                    'yyyy-MM',
                    { locale: ko },
                  )

                  let tooltipContent = `<div class="p-3 bg-card border border-border rounded-xl" style="font-family:Pretendard,sans-serif;font-size:13px;">
                      <div class="font-semibold text-foreground mb-2 text-center">${date}</div>
                      <div class="space-y-2">
                      `

                  series.forEach(
                    (seriesItem: number[], seriesIndex: number) => {
                      const seriesName = w.config.series[seriesIndex].name
                      const seriesValue = seriesItem[dataPointIndex]
                      const seriesColor = w.globals.colors[seriesIndex]

                      const value =
                        typeof seriesValue === 'number'
                          ? seriesValue
                          : Number(seriesValue)

                      if (!isNaN(value)) {
                        tooltipContent += `
                          <div class="flex items-center justify-between gap-4">
                            <span class="text-xs text-muted-foreground">${seriesName}:</span>
                            <span class="ml-2 font-bold " style="color:${seriesColor}">${value.toFixed(
                              2,
                            )}%</span>
                          </div>
                        `
                      }
                    },
                  )

                  tooltipContent += `</div></div>`

                  return tooltipContent
                },
              },
              stroke: {
                width: 2,
                curve: 'smooth',
              },
              grid: {
                borderColor: '#e2e2e7',
                row: {
                  colors: ['transparent', 'transparent'],
                  opacity: 0,
                },
              },
            }}
            series={reworkChartSeries}
            containerClass="w-full h-80"
          />
        )}
      </div>

      {hasResult && (
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-medium tracking-tight mb-4">성과 지표</h2>

          <ul className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <li className="p-4 bg-muted rounded-xl">
              <h3 className="text-xs font-medium text-muted-foreground mb-1">
                시작 금액
              </h3>
              <p className="text-lg font-medium text-foreground">
                {formatUsd(initialAmountWatch)}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <h3 className="text-xs font-medium text-muted-foreground mb-1">
                최종 금액
              </h3>
              <p className="text-lg font-medium text-foreground">
                {formatUsd(metrics.finalAmount)}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <h3 className="text-xs font-medium text-muted-foreground mb-1">
                누적 수익률
              </h3>
              <p
                className={twMerge(
                  'text-lg font-medium',
                  DIRECTION_TEXT_CLASS[directionOf(totalReturnText)],
                )}
              >
                {totalReturnText}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">
                  CAGR
                </h3>
                <CustomTooltip
                  focusable
                  triggerLabel="CAGR 설명"
                  content={
                    <div className="flex gap-2 flex-col">
                      <span>
                        연평균 복합 성장률 (Compound Annual Growth Rate).
                      </span>
                      <span>
                        투자의 연간 성장률을 복리 효과를 고려하여 계산한 지표.
                      </span>
                    </div>
                  }
                  contentClass="py-2"
                >
                  <InfoIcon aria-hidden="true" className="size-3" />
                </CustomTooltip>
              </div>
              <p
                className={twMerge(
                  'text-lg font-medium',
                  DIRECTION_TEXT_CLASS[directionOf(cagrText)],
                )}
              >
                {cagrText}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">
                  MDD
                </h3>
                <CustomTooltip
                  focusable
                  triggerLabel="MDD 설명"
                  content={
                    <div className="flex gap-2 flex-col">
                      <span>최대낙폭 (Maximum Drawdown).</span>
                      <span>고점 대비 최대 손실률을 의미한다.</span>
                    </div>
                  }
                  contentClass="py-2"
                >
                  <InfoIcon aria-hidden="true" className="size-3" />
                </CustomTooltip>
              </div>

              <p
                className={twMerge(
                  'text-lg font-medium',
                  DIRECTION_TEXT_CLASS[directionOf(mddText)],
                )}
              >
                {mddText}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">
                  변동성 (연간)
                </h3>
                <CustomTooltip
                  focusable
                  triggerLabel="변동성 설명"
                  content={
                    <div className="flex flex-col gap-1">
                      <span>변동성 (Volatility).</span>
                      <span>투자 수익률의 변동 정도를 의미.</span>
                      <span>
                        높은 변동성이라면 리스크가 높지만 높은 수익기회가 존재.
                        낮은 변동성이라면 안정적인 패턴
                      </span>
                    </div>
                  }
                >
                  <InfoIcon aria-hidden="true" className="size-3" />
                </CustomTooltip>
              </div>
              <p className="text-lg font-medium text-foreground">
                {(metrics.volatility * 100).toFixed(2)}%
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">
                  샤프 비율
                </h3>
                <CustomTooltip
                  focusable
                  triggerLabel="샤프 비율 설명"
                  content={
                    <div className="flex flex-col gap-1">
                      <span>샤프 비율 (Sharpe Ratio). 위험 대비 수익률.</span>
                      <span>
                        무위험 수익률에 대한 포트폴리오 수익률을 변동성으로 나눈
                        것.
                      </span>
                      <span>높을 수록 단위 위험당 더 많을 수익을 의미</span>
                    </div>
                  }
                >
                  <InfoIcon aria-hidden="true" className="size-3" />
                </CustomTooltip>
              </div>

              {/* 등급성 지표에는 상승·하락 색을 쓰지 않는다(docs/research.md 스타일 시스템) */}
              <p className="text-lg font-medium text-foreground">
                {metrics.sharpRatio.toFixed(3)}
              </p>
            </li>

            <li className="p-4 bg-muted rounded-xl">
              <h3 className="text-xs font-medium text-muted-foreground mb-1">
                분석 기간
              </h3>
              <p className="text-lg font-medium text-foreground">
                {/* CAGR과 같은 기준(시뮬레이션의 실제 개월 수) */}
                {formatPeriodMonths(
                  Math.max(portfolioSimulationData.length - 1, 0),
                )}
              </p>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}

export default PortfolioMetrics
