import LineChart from '#/components/chart/lineChart'
import {
  APEX_TOOLTIP_RESET_CLASS,
  RESULT_CHART_AREA_CLASS,
  buildBenchmarkSeriesItems,
  buildPortfolioSeriesItem,
  buildResultChartOptions,
  buildResultChartSubtitle,
} from '#/components/backtesting/backtestingChartModel'
import ResultChartFooter from '#/components/backtesting/resultChartFooter'
import PageContainer from '#/components/container/pageContainer'
import DeletePortfolioDialog from '#/components/dialog/deletePortfolioDialog'
import { titleDisplay } from '#/components/home/titleModel'
import {
  formatPortfolioPeriod,
  portfolioDisplayName,
} from '#/components/home/portfolioListModel'
import PerformanceTiles from '#/components/performanceTiles'
import ContributionSummary from '#/components/contributionSummary'
import { buildContributionSummary } from '#/lib/finance/contribution'
import SectionTitle from '#/components/sectionTitle'
import { calculateRiskRatios } from '#/lib/finance/metrics'
import PortfolioAssetChips from '#/components/portfolio/portfolioAssetChips'
import { savedMetricsDisplay } from '#/components/portfolio/portfolioDetailModel'
import RiskBubbleCard from '#/components/riskBubbleCard'
import AiAnalysisSection from '#/components/portfolio/aiAnalysisSection'
import CorrelationCard from '#/components/portfolio/correlationCard'
import DividendCard from '#/components/portfolio/dividendCard'
import MarketSensitivityCard from '#/components/portfolio/marketSensitivityCard'
import DrawdownCard from '#/components/portfolio/drawdownCard'
import RollingCard from '#/components/portfolio/rollingCard'
import LookThroughCard from '#/components/portfolio/lookThroughCard'
import ReturnsTable from '#/components/portfolio/returnsTable'
import { Button } from '#/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import {
  RebalanceFrequency,
  rebalanceFrequencyToKorean,
} from '#/interface/enum/rebalanceFrequency'
import useDeletePortfolio from '#/lib/hooks/mutation/useDeletePortfolio'
import useBacktestingMonthly from '#/lib/hooks/query/useBacktestingMonthly'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import usePortfolio, { fetchPortfolio } from '#/lib/hooks/query/usePortfolio'
import { queryKeys } from '#/lib/hooks/query/keys'
import { getQueryClient } from '#/lib/queryProvider'
import usePortfolioSimulationMonthly from '#/lib/hooks/usePortfolioSimulationMonthly'
import { formatSignedPercent, formatUsd } from '#/lib/utils'
import {
  Link,
  createFileRoute,
  useNavigate,
  useRouteContext,
} from '@tanstack/react-router'
import { format } from 'date-fns'
import z from 'zod'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import type { ReactNode } from 'react'

const CHART_CLASS = `${RESULT_CHART_AREA_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`
const SKELETON_CLASS = 'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

const DETAIL_TABS = [
  { value: 'returns', label: '수익' },
  { value: 'risk', label: '위험' },
  { value: 'composition', label: '구성·AI' },
] as const
type DetailTab = (typeof DETAIL_TABS)[number]['value']
const DEFAULT_TAB: DetailTab = 'returns'

// 모르는 값은 기본 탭으로 본다(주소를 손으로 고쳐도 화면이 깨지지 않게)
const searchSchema = z.object({
  tab: z.enum(['returns', 'risk', 'composition']).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/portfolio/$id')({
  validateSearch: searchSchema,
  // 탭 제목에 포트폴리오 이름을 쓰기 위해 미리 불러온다. 실패해도 화면은 컴포넌트의 오류 상태로 처리한다.
  // 이름만 돌려준다: SSR에서 loader 결과는 HTML에 실리는데, 날짜는 서버 시간대로 변환돼 있어 쓰지 않는다
  loader: async ({ params }) => {
    try {
      const portfolio = await getQueryClient().ensureQueryData({
        queryKey: queryKeys.portfolios.detail(params.id),
        queryFn: () => fetchPortfolio(params.id),
      })
      return { name: portfolio?.name.trim() ?? '' }
    } catch {
      return { name: '' }
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData?.name || '포트폴리오 상세'} | Portfolio Visualizer`,
      },
    ],
  }),
  component: RouteComponent,
})

// 불러오기 오류·없는 포트폴리오. Home 오류 카드와 같은 형식
function StateCard({
  title,
  alert = false,
  children,
}: {
  title: string
  alert?: boolean
  children: ReactNode
}) {
  return (
    <PageContainer>
      <div className="rounded-xl border border-border bg-card p-6">
        <div
          role={alert ? 'alert' : undefined}
          className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 p-6 text-center"
        >
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          {children}
        </div>
      </div>
    </PageContainer>
  )
}

function RouteComponent() {
  const { id } = Route.useParams()
  const tab: DetailTab = Route.useSearch().tab ?? DEFAULT_TAB
  const navigate = useNavigate()
  const { session } = useRouteContext({ from: '/_authenticated' })
  const { isGuest } = titleDisplay(session.user)
  const { mutate: deletePortfolio, isPending: deleting } = useDeletePortfolio()

  const {
    data: portfolioData,
    isLoading: portfolioLoading,
    isError: portfolioError,
    refetch: refetchPortfolio,
  } = usePortfolio({ id })

  const {
    data: monthlyPortfolioData,
    isLoading: monthlyLoading,
    isError: monthlyError,
    refetch: refetchMonthly,
  } = useBacktestingMonthly({
    req: {
      ticker: portfolioData?.assets.map((asset) => asset.symbol) ?? [],
      startDate: portfolioData?.setting.startDate,
      endDate: portfolioData?.setting.endDate,
      rebalanceFrequency:
        portfolioData?.setting.rebalanceFrequency ?? RebalanceFrequency.MONTHLY,
    },
    options: {
      enabled: !!portfolioData && !!portfolioData.assets.length,
    },
  })

  const simulation = usePortfolioSimulationMonthly({
    data: monthlyPortfolioData,
    initialAmount: portfolioData?.initialAmount ?? 0,
    monthlyContribution: portfolioData?.monthlyContribution ?? 0,
    setting: portfolioData?.setting ?? {
      startDate: new Date(),
      endDate: new Date(),
      rebalanceFrequency: RebalanceFrequency.MONTHLY,
    },
    assets: portfolioData?.assets ?? [],
  })

  const {
    data: benchmarks,
    isLoading: benchmarkLoading,
    isError: benchmarkError,
  } = useBenchmarks({
    startDate: portfolioData?.setting.startDate ?? new Date(),
    endDate: portfolioData?.setting.endDate ?? new Date(),
  })

  // 결과 차트 계열·옵션은 백테스트 결과와 같은 함수를 쓴다(docs/design/portfolio.md 결정 1)
  const series = useMemo(() => {
    if (!portfolioData || simulation.length === 0) return []
    return [
      buildPortfolioSeriesItem(portfolioData.name, simulation),
      ...buildBenchmarkSeriesItems(benchmarks ?? [], simulation),
    ].filter((item) => item.data.length > 0)
  }, [benchmarks, portfolioData, simulation])
  const options = useMemo(() => buildResultChartOptions(series), [series])
  // 저장하지 않는 지표라 차트와 같은 시뮬레이션으로 계산한다. 계산 전·불가면 null
  const riskRatios = useMemo(
    () =>
      simulation.length >= 2
        ? calculateRiskRatios(
            simulation.map((point) => point.performanceValue ?? point.portfolioValue),
          )
        : null,
    [simulation],
  )
  const apexSeries = useMemo(
    () => series.map((item) => ({ name: item.name, data: item.data })),
    [series],
  )
  const contribution = useMemo(
    () =>
      buildContributionSummary(simulation, portfolioData?.monthlyContribution ?? 0),
    [simulation, portfolioData?.monthlyContribution],
  )

  if (portfolioLoading) {
    return (
      <PageContainer>
        <div role="status" className="flex flex-col gap-6">
          <span className="sr-only">포트폴리오를 불러오는 중입니다</span>
          <div className={`h-24 ${SKELETON_CLASS}`} />
          <div className={`h-56 ${SKELETON_CLASS}`} />
          <div className={`h-96 md:h-[28rem] ${SKELETON_CLASS}`} />
        </div>
      </PageContainer>
    )
  }

  if (portfolioError) {
    return (
      <StateCard title="포트폴리오를 불러오지 못했습니다" alert>
        <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
        <Button size="sm" variant="outline" onClick={() => refetchPortfolio()}>
          다시 시도
        </Button>
      </StateCard>
    )
  }

  // 없는 id, 다른 사람의 포트폴리오, 삭제된 포트폴리오는 서버가 null을 준다
  if (!portfolioData) {
    return (
      <StateCard title="포트폴리오를 찾을 수 없습니다">
        <p className="text-sm text-muted-foreground">
          삭제되었거나 접근할 수 없는 포트폴리오입니다.
          {isGuest && ' 게스트 계정은 생성한 뒤 하루가 지나면 자동 삭제됩니다.'}
        </p>
        <Button asChild size="sm" variant="outline">
          <Link to="/portfolio">내 포트폴리오로</Link>
        </Button>
      </StateCard>
    )
  }

  const name = portfolioDisplayName(portfolioData.name)
  const saved = savedMetricsDisplay(portfolioData.metrics)
  const period = formatPortfolioPeriod(
    portfolioData.setting.startDate,
    portfolioData.setting.endDate,
  )
  // 상단 지표는 저장 시점 값을 그대로 보인다(결정 6)
  const metricTexts = {
    totalReturn: formatSignedPercent(portfolioData.metrics.totalReturn),
    mdd: saved.mddText,
    cagr: saved.cagrText,
    finalAmount: formatUsd(portfolioData.metrics.finalAmount),
    initialAmount:
      portfolioData.monthlyContribution > 0
        ? `${formatUsd(portfolioData.initialAmount)} + 매달 ${formatUsd(portfolioData.monthlyContribution)}`
        : formatUsd(portfolioData.initialAmount),
    volatility: saved.volatilityText,
    sharpe: saved.sharpeText,
  }
  const [subtitleLine1, subtitleLine2] = buildResultChartSubtitle(
    simulation,
    portfolioData.setting.rebalanceFrequency,
  )
  const chartStatus = monthlyLoading ? 'loading' : monthlyError ? 'error' : 'ready'

  return (
    <PageContainer>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <Button asChild variant="ghost" size="sm" className="self-start">
            <Link to="/portfolio">
              <ArrowLeft aria-hidden="true" />내 포트폴리오
            </Link>
          </Button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="min-w-0 break-words text-3xl font-medium tracking-tight">{name}</h1>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                // 호버하면 색을 뒤집어 누를 수 있는 버튼임을 분명히 한다
                className="text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Link to="/backtesting" search={{ id }} aria-label={`${name} 수정`}>
                  <Pencil aria-hidden="true" />
                  수정
                </Link>
              </Button>
              {/* 삭제하면 이 화면은 더 볼 것이 없으므로 목록으로 간다(결정 5) */}
              <DeletePortfolioDialog
                name={name}
                onDelete={() =>
                  deletePortfolio(id, {
                    onSuccess: () => navigate({ to: '/portfolio' }),
                  })
                }
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleting}
                  aria-label={`${name} 삭제`}
                  className="text-red-700 hover:border-red-700 hover:bg-red-700 hover:text-destructive-foreground"
                >
                  <Trash2 aria-hidden="true" />
                  삭제
                </Button>
              </DeletePortfolioDialog>
            </div>
          </div>
          {portfolioData.description && (
            <p className="text-sm text-muted-foreground">{portfolioData.description}</p>
          )}
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {period && <span>기간 {period}</span>}
            <span>
              {rebalanceFrequencyToKorean(portfolioData.setting.rebalanceFrequency)} 리밸런싱
            </span>
            <span>초기 {formatUsd(portfolioData.initialAmount)}</span>
            {portfolioData.monthlyContribution > 0 && (
              <span>매달 {formatUsd(portfolioData.monthlyContribution)}</span>
            )}
            <span>생성 {format(portfolioData.created, 'yyyy.MM.dd')}</span>
          </p>
          <PortfolioAssetChips assets={portfolioData.assets} linkToEtf />
        </div>

        <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
          <SectionTitle
            title="성과 지표"
            info={
              <>
                <p>저장할 때 계산한 값입니다.</p>
                <p className="text-muted-foreground">
                  Sortino·Calmar 비율은 저장하지 않아서, 아래 차트와 같은 가격 데이터로 그때그때 계산합니다.
                </p>
              </>
            }
          />
          {saved.notComputed && (
            <p role="note" className="text-sm text-muted-foreground">
              이 포트폴리오는 지표 일부가 저장되지 않았습니다. 수정에서 다시 실행해
              저장하면 채워집니다.
            </p>
          )}
          <div className="@container">
            <PerformanceTiles
              texts={metricTexts}
              riskRatios={riskRatios}
              withContribution={!!contribution}
            />
            {contribution && <ContributionSummary summary={contribution} />}
          </div>
        </section>

        {/* 카드가 많아 세 묶음 탭으로 나눈다(docs/design/portfolio-analysis.md 결정 7). 머리·성과 지표는 탭 위에 늘 보인다.
            고른 탭은 주소(?tab=)에 남겨 공유·뒤로 가기에도 유지한다. 숨은 탭은 그리지 않아 차트는 열 때 그린다 */}
        <Tabs
          value={tab}
          onValueChange={(value) =>
            navigate({
              to: '.',
              search: { tab: value === DEFAULT_TAB ? undefined : (value as DetailTab) },
              replace: true,
              resetScroll: false,
            })
          }
        >
          <TabsList aria-label="분석 묶음">
            {DETAIL_TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="returns">
            <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-medium tracking-tight">누적 수익률</h2>
                <p className="text-sm text-muted-foreground">{subtitleLine1}</p>
                <p className="text-sm text-muted-foreground">{subtitleLine2}</p>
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
                    <Button size="sm" variant="outline" onClick={() => refetchMonthly()}>
                      다시 시도
                    </Button>
                  </div>
                ) : series.length === 0 ? (
                  <div
                    role="status"
                    className="flex h-full items-center justify-center text-center text-muted-foreground"
                  >
                    {portfolioData.assets.length === 0
                      ? '구성 종목이 없습니다'
                      : '공통으로 사용할 월별 가격 데이터가 없습니다.'}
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
                  benchmarkLoading={benchmarkLoading}
                  benchmarkError={benchmarkError}
                />
              )}
            </section>

            <ReturnsTable points={simulation} status={chartStatus} />

            <RollingCard
              series={series}
              months={Math.max(simulation.length - 1, 0)}
              status={chartStatus}
            />
          </TabsContent>

          <TabsContent value="risk">
            <DrawdownCard points={simulation} series={series} status={chartStatus} />

            <RiskBubbleCard
              portfolioData={portfolioData}
              monthlyPortfolioData={monthlyPortfolioData ?? []}
              portfolioPoint={
                saved.notComputed
                  ? null
                  : {
                      cagr: portfolioData.metrics.cagr,
                      volatility: portfolioData.metrics.volatility,
                    }
              }
              periodText={period}
              status={chartStatus}
              onRetry={() => refetchMonthly()}
            />

            <MarketSensitivityCard
              points={simulation}
              series={series}
              status={chartStatus}
            />

            <CorrelationCard
              prices={monthlyPortfolioData ?? []}
              symbols={portfolioData.assets.map((asset) => asset.symbol)}
              series={series}
              firstMonth={simulation[0]?.yearMonth}
              lastMonth={simulation.at(-1)?.yearMonth}
              status={chartStatus}
            />
          </TabsContent>

          <TabsContent value="composition">
            <LookThroughCard assets={portfolioData.assets} />

            <DividendCard
              points={simulation}
              prices={monthlyPortfolioData ?? []}
              status={chartStatus}
            />

            <AiAnalysisSection
              portfolioId={id}
              assets={portfolioData.assets}
              setting={portfolioData.setting}
              monthlyContribution={portfolioData.monthlyContribution}
            />
          </TabsContent>
        </Tabs>
      </div>
    </PageContainer>
  )
}
