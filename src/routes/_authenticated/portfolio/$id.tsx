import LineChart from '#/components/chart/lineChart'
import { savedMetricsDisplay } from '#/components/portfolio/portfolioDetailModel'
import { describeReturnLineChart } from '#/components/chart/lineChartDescription'
import PageContainer from '#/components/container/pageContainer'
import RiskBubbleCard from '#/components/riskBubbleCard'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  RebalanceFrequency,
  rebalanceFrequencyToKorean,
} from '#/interface/enum/rebalanceFrequency'
import useBacktestingMonthly from '#/lib/hooks/query/useBacktestingMonthly'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import usePortfolio, { fetchPortfolio } from '#/lib/hooks/query/usePortfolio'
import { queryKeys } from '#/lib/hooks/query/keys'
import { getQueryClient } from '#/lib/queryProvider'
import usePortfolioSimulationMonthly from '#/lib/hooks/usePortfolioSimulationMonthly'
import { twColor } from '#/lib/resource'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
  formatUsd,
} from '#/lib/utils'
import { createFileRoute } from '@tanstack/react-router'
import type { ApexOptions } from 'apexcharts'
import { differenceInYears, format } from 'date-fns'
import { ko } from 'date-fns/locale'
import {
  Activity,
  Calendar,
  DollarSign,
  Minus,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useMemo } from 'react'

const getChartOptions = (
  startDate: Date,
  endDate: Date,
  description?: string,
): ApexOptions => ({
  chart: {
    height: 400,
    type: 'line',
    toolbar: {
      show: true,
    },
    // 스크린리더용 요약(Home 벤치마크 차트와 같은 규칙)
    accessibility: { description },
  },
  colors: [twColor('red-500'), twColor('blue-600'), twColor('green-500')],
  dataLabels: {
    enabled: false,
  },
  xaxis: {
    type: 'datetime',
    labels: {
      datetimeUTC: false,
      format:
        differenceInYears(endDate, startDate) >= 2 ? 'yy-MM' : 'yyyy-MM-dd',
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

      let tooltipContent = `<div class="p-3 bg-card border border-border rounded-lg ">
                      <div class="font-semibold text-foreground mb-3 text-center">${date}</div>
                      <div class="space-y-2">
                      `

      series.forEach((seriesItem: number[], seriesIndex: number) => {
        const seriesName = w.config.series[seriesIndex].name
        const seriesValue = seriesItem[dataPointIndex]
        const seriesColor = w.globals.colors[seriesIndex]

        const value =
          typeof seriesValue === 'number' ? seriesValue : Number(seriesValue)

        if (!isNaN(value)) {
          tooltipContent += `
                          <div class="flex items-center justify-between">
                            <span class="text-sm font-medium text-muted-foreground">${seriesName}:</span>
                            <span class="ml-2 font-bold " style="color:${seriesColor}">${value.toFixed(
                              2,
                            )}%</span>
                          </div>
                        `
        }
      })

      tooltipContent += `</div></div>`

      return tooltipContent
    },
  },
  stroke: {
    width: 2,
    curve: 'smooth',
  },
  grid: {
    borderColor: '#e7e7e7',
    row: {
      colors: ['#f3f3f3', 'transparent'],
      opacity: 0.5,
    },
  },
})

export const Route = createFileRoute('/_authenticated/portfolio/$id')({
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

function RouteComponent() {
  const { id } = Route.useParams()

  const {
    data: portfolioData,
    isLoading: portfolioLoading,
    isError: portfolioError,
  } = usePortfolio({ id })

  const { data: monthlyPortfolioData, isError: monthlyError } =
    useBacktestingMonthly({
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

  const portfolioSimulationMonthlyData = usePortfolioSimulationMonthly({
    data: monthlyPortfolioData,
    initialAmount: portfolioData?.initialAmount ?? 0,
    setting: portfolioData?.setting ?? {
      startDate: new Date(),
      endDate: new Date(),
      rebalanceFrequency: RebalanceFrequency.MONTHLY,
    },
    assets: portfolioData?.assets ?? [],
  })

  const { data: benchmarks, isError: benchmarkError } = useBenchmarks({
    startDate: portfolioData?.setting.startDate ?? new Date(),
    endDate: portfolioData?.setting.endDate ?? new Date(),
  })

  const reworkChartSeries = useMemo(() => {
    const portfolioSeries = {
      name: 'Portfolio',
      data:
        portfolioSimulationMonthlyData.length === 0
          ? [{ x: 0, y: 0 }]
          : portfolioSimulationMonthlyData.map((item) => ({
              x: new Date(item.yearMonth).getTime(),
              y: item.cumulativeReturnsPercent,
            })),
    }

    if (!benchmarks?.length || !portfolioData) return [portfolioSeries]

    const start = new Date(portfolioData.setting.startDate)
    const end = new Date(portfolioData.setting.endDate)
    const toYM = (d: Date) => d.getFullYear() * 100 + d.getMonth() + 1

    const filteredBenchmarks = benchmarks.filter(({ year_month }) => {
      const [y, m] = year_month.split('-').map(Number)
      const ym = y * 100 + m
      return ym >= toYM(start) && ym <= toYM(end)
    })

    const symbols = [...new Set(filteredBenchmarks.map((b) => b.symbol))]

    const benchmarkSeries = symbols.map((symbol) => {
      const symbolData = filteredBenchmarks
        .filter((b) => b.symbol === symbol)
        .sort((a, b) => a.year_month.localeCompare(b.year_month))

      const baseValue = symbolData[0]?.cumulative_value || 100

      return {
        name: `${symbol} (벤치마크)`,
        data: symbolData.map((d) => ({
          x: new Date(d.year_month).getTime(),
          y: ((d.cumulative_value - baseValue) / baseValue) * 100,
        })),
      }
    })

    return [portfolioSeries, ...benchmarkSeries]
  }, [benchmarks, portfolioData, portfolioSimulationMonthlyData])

  // 총 수익률 표기와 방향(표시 문자열의 부호 기준, Home과 같은 규칙)
  const returnDisplay = useMemo(() => {
    const text = formatSignedPercent(portfolioData?.metrics.totalReturn)
    const direction = directionOf(text)
    const Icon =
      direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus
    return {
      text,
      icon: <Icon aria-hidden="true" className="h-5 w-5" />,
      color: DIRECTION_TEXT_CLASS[direction],
    }
  }, [portfolioData])

  const saved = savedMetricsDisplay(portfolioData?.metrics ?? {})

  if (portfolioLoading) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center min-h-100">
          <div className="text-lg text-muted-foreground">로딩 중...</div>
        </div>
      </PageContainer>
    )
  }

  if (portfolioError || !portfolioData) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center min-h-100">
          <div className="text-lg text-destructive">
            포트폴리오를 불러오는데 실패했습니다.
          </div>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="space-y-8">
        {/* 헤더 섹션 */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold tracking-tight">
                {portfolioData.name}
              </h1>
              {portfolioData.description && (
                <p className="text-muted-foreground mt-2">
                  {portfolioData.description}
                </p>
              )}
            </div>
            <Badge variant="outline" className="text-sm">
              <Calendar className="h-3 w-3 mr-1" />
              {format(portfolioData.created, 'yyyy년 MM월 dd일')} 생성
            </Badge>
          </div>
        </div>

        {/* 핵심 지표 카드 그리드 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 총 수익률 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">총 수익률</CardTitle>
              {returnDisplay.icon}
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${returnDisplay.color}`}>
                {returnDisplay.text}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                초기 투자금 대비
              </p>
            </CardContent>
          </Card>

          {/* 최종 자산 가치 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">자산 가치</CardTitle>
              <DollarSign className="h-5 w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatUsd(portfolioData.metrics.finalAmount)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                초기: {formatUsd(portfolioData.initialAmount)}
              </p>
            </CardContent>
          </Card>

          {/* CAGR */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                연평균 수익률
              </CardTitle>
              <Target className="h-5 w-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${saved.notComputed ? 'text-muted-foreground' : DIRECTION_TEXT_CLASS[saved.cagrDirection]}`}
              >
                {saved.cagrText}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {saved.notComputed ? '다시 저장하면 계산됩니다' : 'CAGR'}
              </p>
            </CardContent>
          </Card>

          {/* 샤프 비율 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">샤프 비율</CardTitle>
              <Activity className="h-5 w-5 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{saved.sharpeText}</div>
              <p className="text-xs text-muted-foreground mt-1">
                위험 대비 수익
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 리스크 지표 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* MDD */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-red-700" />
                <CardTitle className="text-xl">최대 낙폭 (MDD)</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div
                className={`text-3xl font-bold ${saved.notComputed ? 'text-muted-foreground' : 'text-red-700'}`}
              >
                {saved.mddText}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                투자 기간 중 최대 하락률
              </p>
            </CardContent>
          </Card>

          {/* 백테스팅 설정 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                <CardTitle className="text-xl">백테스팅 설정</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">시작일</span>
                  <span className="font-semibold">
                    {format(portfolioData.setting.startDate, 'yyyy-MM-dd')}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">종료일</span>
                  <span className="font-semibold">
                    {format(portfolioData.setting.endDate, 'yyyy-MM-dd')}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    리밸런싱 주기
                  </span>
                  <Badge variant="secondary">
                    {rebalanceFrequencyToKorean(
                      portfolioData.setting.rebalanceFrequency,
                    )}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">백테스트 차트</CardTitle>
            <Activity className="h-5 w-5 text-orange-600" />
          </CardHeader>
          <CardContent>
            {/* 일부 데이터를 받지 못하면 빈 선을 그대로 두지 않고 알린다 */}
            {(monthlyError || benchmarkError) && (
              <p role="alert" className="mb-2 text-sm text-destructive">
                {monthlyError
                  ? '포트폴리오 수익률 데이터를 불러오지 못했습니다.'
                  : '벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.'}
              </p>
            )}
            <LineChart
              options={getChartOptions(
                portfolioData.setting.startDate,
                portfolioData.setting.endDate,
                describeReturnLineChart('포트폴리오 누적 수익률', reworkChartSeries),
              )}
              series={reworkChartSeries}
              containerClass="w-full h-80"
            />
          </CardContent>
        </Card>

        <RiskBubbleCard
          portfolioData={portfolioData}
          monthlyPortfolioData={monthlyPortfolioData ?? []}
        />
      </div>
    </PageContainer>
  )
}
