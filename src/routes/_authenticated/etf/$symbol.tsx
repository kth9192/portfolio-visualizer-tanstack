import LineChart from '#/components/chart/lineChart'
import {
  APEX_TOOLTIP_RESET_CLASS,
  RESULT_CHART_AREA_CLASS,
  buildBenchmarkSeriesItems,
  buildPortfolioSeriesItem,
  buildResultChartOptions,
} from '#/components/backtesting/backtestingChartModel'
import {
  PERIOD_PRESETS,
  getPeriodPresetRange,
} from '#/components/backtesting/backtestingRunModel'
import type { PeriodPreset } from '#/components/backtesting/backtestingRunModel'
import ResultChartFooter from '#/components/backtesting/resultChartFooter'
import PageContainer from '#/components/container/pageContainer'
import {
  ETF_INITIAL_AMOUNT,
  buildEtfFacts,
  buildEtfMetricTexts,
} from '#/components/etf/etfDetailModel'
import { formatPeriod } from '#/components/home/benchmarkChartModel'
import PerformanceTiles from '#/components/performanceTiles'
import DividendCard from '#/components/portfolio/dividendCard'
import MarketSensitivityCard from '#/components/portfolio/marketSensitivityCard'
import LookThroughCard from '#/components/portfolio/lookThroughCard'
import RollingCard from '#/components/portfolio/rollingCard'
import SectionTitle from '#/components/sectionTitle'
import { Button } from '#/components/ui/button'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { calculateRiskRatios, formatPeriodMonths } from '#/lib/finance/metrics'
import useBacktestingMonthly from '#/lib/hooks/query/useBacktestingMonthly'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import useEtfDetail from '#/lib/hooks/query/useEtfDetail'
import usePortfolioSimulationMonthly from '#/lib/hooks/usePortfolioSimulationMonthly'
import {
  Link,
  createFileRoute,
  useCanGoBack,
  useRouter,
} from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useMemo, useState } from 'react'

const CHART_CLASS = `${RESULT_CHART_AREA_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`
const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'
// DB에서 가장 이른 상장(QQQ 1999-03)보다 앞
const ETF_MAX_START = new Date(1990, 0, 1)
const CARD_CLASS =
  'flex flex-col gap-4 bg-card rounded-xl border border-border p-6'

export const Route = createFileRoute('/_authenticated/etf/$symbol')({
  head: ({ params }) => ({
    meta: [{ title: `${params.symbol.toUpperCase()} | Portfolio Visualizer` }],
  }),
  component: RouteComponent,
})

function RouteComponent() {
  const symbol = Route.useParams().symbol.toUpperCase()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const detail = useEtfDetail(symbol)

  // ETF 상세는 상장 이후 전체가 기본이다(백테스트 기본 3년과 다르다: 종목 자체의 이력을 보는 화면)
  const [preset, setPreset] = useState<PeriodPreset>('max')
  // 백테스트의 「최대」는 2000-01부터라(연도 선택 하한) 1999년 상장인 QQQ가 잘린다.
  // 여기서는 「상장 이후」라 시작을 더 이르게 두고, 실제 시작은 첫 가격 달이 정한다
  const range = useMemo(() => {
    const presetRange = getPeriodPresetRange(preset)
    return preset === 'max'
      ? { ...presetRange, startDate: ETF_MAX_START }
      : presetRange
  }, [preset])
  const setting = useMemo(
    () => ({ ...range, rebalanceFrequency: RebalanceFrequency.MONTHLY }),
    [range],
  )
  const assets = useMemo(() => [{ symbol, weight: 1, shares: 0 }], [symbol])

  const monthly = useBacktestingMonthly({
    req: { ticker: [symbol], ...setting },
    options: { enabled: !!detail.data },
  })
  const simulation = usePortfolioSimulationMonthly({
    data: monthly.data,
    initialAmount: ETF_INITIAL_AMOUNT,
    setting,
    assets,
  })
  const benchmarks = useBenchmarks(range)

  const series = useMemo(() => {
    if (simulation.length === 0) return []
    return [
      buildPortfolioSeriesItem(symbol, simulation),
      // 벤치마크와 같은 종목(VTI·QQQ)이면 같은 선이 둘 생기므로 뺀다
      ...buildBenchmarkSeriesItems(benchmarks.data ?? [], simulation).filter(
        (item) => item.key !== symbol,
      ),
    ].filter((item) => item.data.length > 0)
  }, [benchmarks.data, simulation, symbol])
  const options = useMemo(() => buildResultChartOptions(series), [series])
  const apexSeries = useMemo(
    () => series.map((item) => ({ name: item.name, data: item.data })),
    [series],
  )
  const metricTexts = useMemo(
    () => buildEtfMetricTexts(simulation),
    [simulation],
  )
  const riskRatios = useMemo(
    () =>
      simulation.length >= 2
        ? calculateRiskRatios(simulation.map((point) => point.portfolioValue))
        : null,
    [simulation],
  )

  const backButton = canGoBack ? (
    <Button
      variant="ghost"
      size="sm"
      className="self-start"
      onClick={() => router.history.back()}
    >
      <ArrowLeft aria-hidden="true" />
      뒤로
    </Button>
  ) : (
    <Button asChild variant="ghost" size="sm" className="self-start">
      <Link to="/portfolio">
        <ArrowLeft aria-hidden="true" />내 포트폴리오
      </Link>
    </Button>
  )

  if (detail.isLoading) {
    return (
      <PageContainer>
        <div role="status" className="flex flex-col gap-6">
          <span className="sr-only">ETF 정보를 불러오는 중입니다</span>
          <div className={`h-24 ${SKELETON_CLASS}`} />
          <div className={`h-56 ${SKELETON_CLASS}`} />
          <div className={`h-96 md:h-[28rem] ${SKELETON_CLASS}`} />
        </div>
      </PageContainer>
    )
  }

  if (detail.isError || !detail.data) {
    return (
      <PageContainer>
        <div className="flex flex-col gap-3">
          {backButton}
          <div className="rounded-xl border border-border bg-card p-6">
            <div
              role={detail.isError ? 'alert' : undefined}
              className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 p-6 text-center"
            >
              <h2 className="text-lg font-semibold text-foreground">
                {detail.isError
                  ? 'ETF 정보를 불러오지 못했습니다'
                  : `${symbol}을(를) 찾을 수 없습니다`}
              </h2>
              <p className="text-sm text-muted-foreground">
                {detail.isError
                  ? '잠시 후 다시 시도해 주세요.'
                  : '등록되지 않은 ETF입니다.'}
              </p>
              {detail.isError && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => detail.refetch()}
                >
                  다시 시도
                </Button>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    )
  }

  const facts = buildEtfFacts(detail.data)
  const firstMonth = simulation[0]?.yearMonth
  const lastMonth = simulation.at(-1)?.yearMonth
  const periodText =
    firstMonth && lastMonth
      ? `${formatPeriod(firstMonth, lastMonth)} (${formatPeriodMonths(simulation.length - 1)})`
      : ''
  const chartStatus = monthly.isLoading
    ? 'loading'
    : monthly.isError
      ? 'error'
      : 'ready'

  return (
    <PageContainer>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          {backButton}
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-medium tracking-tight">{symbol}</h1>
            {detail.data.longName && (
              <p className="text-sm text-muted-foreground">
                {detail.data.longName}
              </p>
            )}
          </div>
          {facts.length > 0 && (
            <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {facts.map((fact) => (
                <div key={fact.label} className="flex gap-1.5">
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="text-foreground">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div
          role="group"
          aria-label="기간"
          className="flex flex-wrap items-center gap-2"
        >
          {PERIOD_PRESETS.map(({ value, label }) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={preset === value ? 'default' : 'outline'}
              aria-pressed={preset === value}
              onClick={() => setPreset(value)}
            >
              {value === 'max' ? '상장 이후' : label}
            </Button>
          ))}
          <span className="text-xs text-muted-foreground">
            종료는 지난달 기준
          </span>
        </div>

        <section className={CARD_CLASS}>
          <SectionTitle
            title="성과 지표"
            info={
              <>
                <p>
                  {formatUsdShort(ETF_INITIAL_AMOUNT)}를 이 ETF 하나에 넣었다고
                  보고 월별 가격으로 계산했습니다.
                </p>
                <p className="text-muted-foreground">
                  수정 종가(배당 재투자) 기준이며 운용보수는 가격에 반영돼
                  있습니다. 매매 수수료·세금은 반영하지 않았습니다.
                </p>
              </>
            }
          />
          {periodText && (
            <p className="text-sm text-muted-foreground">{periodText}</p>
          )}
          {chartStatus === 'loading' ? (
            <div role="status" className={`h-40 ${SKELETON_CLASS}`}>
              <span className="sr-only">성과 지표를 계산하는 중입니다</span>
            </div>
          ) : metricTexts ? (
            <div className="@container">
              <PerformanceTiles texts={metricTexts} riskRatios={riskRatios} />
            </div>
          ) : (
            chartStatus === 'ready' && (
              <p role="status" className="text-sm text-muted-foreground">
                이 기간에는 계산할 월별 가격이 부족합니다.
              </p>
            )
          )}
        </section>

        <section className={CARD_CLASS}>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium tracking-tight">누적 수익률</h2>
            <p className="text-sm text-muted-foreground">
              월별 누적 수익률(수정 종가, 배당 재투자 기준) · 시작 달을 0%로
              둡니다. 점선은 시장 벤치마크입니다.
            </p>
          </div>
          <div className={CHART_CLASS}>
            {chartStatus === 'loading' ? (
              <div role="status" className={`h-full w-full ${SKELETON_CLASS}`}>
                <span className="sr-only">수익률을 계산하는 중입니다</span>
              </div>
            ) : chartStatus === 'error' ? (
              <div
                role="alert"
                className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
              >
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg font-semibold text-foreground">
                    수익률 데이터를 불러오지 못했습니다
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    잠시 후 다시 시도해 주세요.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => monthly.refetch()}
                >
                  다시 시도
                </Button>
              </div>
            ) : series.length === 0 ? (
              <div
                role="status"
                className="flex h-full items-center justify-center text-center text-muted-foreground"
              >
                이 기간에는 월별 가격 데이터가 없습니다.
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
          {series.length > 0 && (
            <ResultChartFooter
              series={series}
              benchmarkLoading={benchmarks.isLoading}
              benchmarkError={benchmarks.isError}
            />
          )}
        </section>

        <RollingCard
          series={series}
          months={Math.max(simulation.length - 1, 0)}
          status={chartStatus}
        />

        <MarketSensitivityCard
          points={simulation}
          series={series}
          status={chartStatus}
          subject="ETF"
        />

        <DividendCard
          points={simulation}
          prices={monthly.data ?? []}
          status={chartStatus}
        />

        <LookThroughCard
          assets={assets}
          title="구성"
          info={
            <>
              <p>이 ETF가 담고 있는 섹터와 상위 보유 종목입니다.</p>
              <p className="text-muted-foreground">
                현재 구성 기준이라 위 기간의 구성과 다를 수 있습니다. 보유
                종목은 상위 10개만 있습니다.
              </p>
            </>
          }
          emptyText="이 ETF에는 구성 자료가 없습니다."
        />
      </div>
    </PageContainer>
  )
}

// $10,000 같은 정수 금액 표기(소수점 없이)
const formatUsdShort = (value: number) => `$${value.toLocaleString('en-US')}`
