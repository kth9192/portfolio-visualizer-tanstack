'use client'

import LineChart from '#/components/chart/lineChart'
import ContributionSummary from '#/components/contributionSummary'
import PerformanceTiles, {
  formatSharpe,
  formatVolatility,
} from '#/components/performanceTiles'
import { Button } from '#/components/ui/button'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { buildContributionSummary } from '#/lib/finance/contribution'
import { calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import { formatSignedPercent, formatUsd } from '#/lib/utils'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import {
  buildBenchmarkSeriesItems,
  APEX_TOOLTIP_RESET_CLASS,
  RESULT_CHART_AREA_CLASS,
  buildPortfolioSeriesItem,
  buildResultChartOptions,
  buildResultChartSubtitle,
} from './backtestingChartModel'
import ResultChartFooter from './resultChartFooter'
import type { BacktestingResultStatus } from './backtestingResultModel'
import type { BacktestingRunInput } from './backtestingRunModel'

const CHART_CLASS = `${RESULT_CHART_AREA_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`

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
  const monthly = runInput?.monthlyContribution ?? 0
  const contribution = useMemo(
    () =>
      hasResult ? buildContributionSummary(portfolioSimulationData, monthly) : null,
    [hasResult, portfolioSimulationData, monthly],
  )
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

  const options = useMemo(() => buildResultChartOptions(series), [series])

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
  const metricTexts = {
    totalReturn: formatSignedPercent(metrics.totalReturn),
    mdd: formatSignedPercent(metrics.mdd * 100),
    cagr: formatSignedPercent(metrics.cagr * 100),
    finalAmount: formatUsd(metrics.finalAmount),
    initialAmount:
      monthly > 0
        ? `${formatUsd(initialAmount)} + 매달 ${formatUsd(monthly)}`
        : formatUsd(initialAmount),
    volatility: formatVolatility(metrics.volatility),
    sharpe: formatSharpe(metrics.sharpRatio),
  }

  // 실행 버튼을 누른 뒤 결과가 나오면(조회가 끝나거나 캐시로 바로 나오면) 한 번만 결과로 이동한다.
  // 첫 진입·입력 변경으로는 움직이지 않는다(docs/design/backtesting.md H-5)
  const scrolledRunIdRef = useRef(runId)
  useEffect(() => {
    if (backtestingLoading || scrolledRunIdRef.current === runId) return
    scrolledRunIdRef.current = runId

    const frameId = requestAnimationFrame(scrollToMetrics)
    return () => cancelAnimationFrame(frameId)
  }, [backtestingLoading, runId, scrollToMetrics])

  const [subtitleLine1, subtitleLine2] = buildResultChartSubtitle(
    portfolioSimulationData,
    rebalanceFrequency,
  )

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
            <p className="text-sm text-muted-foreground">{subtitleLine1}</p>
            <p className="text-sm text-muted-foreground">{subtitleLine2}</p>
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
            <div className="flex h-full items-center justify-center rounded-lg border-2 border-dashed border-border p-6 text-center text-muted-foreground">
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

        {hasResult && (
          <ResultChartFooter
            series={series}
            benchmarkLoading={benchmarkLoading}
            benchmarkError={benchmarkError}
          />
        )}
      </section>

      {hasResult && (
        <section className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-medium tracking-tight mb-4">성과 지표</h2>

          <PerformanceTiles texts={metricTexts} withContribution={!!contribution} />
          {contribution && <ContributionSummary summary={contribution} />}
        </section>
      )}
    </div>
  )
}

export default PortfolioMetrics
