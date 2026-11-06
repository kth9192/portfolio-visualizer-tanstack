import { createPortfolioAssetPackage } from '#/interface/dto/portfolio'
import { PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import useBenchmarks from '#/lib/hooks/query/useBenchmarks'
import { useMonthlySeries } from '#/lib/hooks/useMonthlySeries'
import { BENCHMARK_TICKERS, twColor } from '#/lib/resource'
import type { ApexOptions } from 'apexcharts'
import { subYears } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { useMemo } from 'react'
import LineChart from '../chart/lineChart'
import { Button } from '../ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible'
import {
  buildAriaDescription,
  buildNotices,
  buildTableRows,
  buildTooltipHtml,
  buildTooltipRows,
  createSeriesItem,
  formatAxisPercent,
  formatUtcMonth,
  getSeriesPeriod,
  legendFormatter,
  readCssColor,
} from './benchmarkChartModel'
import type { ChartSeriesItem } from './benchmarkChartModel'
import BenchmarkReturnTable from './benchmarkReturnTable'

// 차트 영역 높이는 여기 한 곳에서만 정한다(옵션 chart.height는 react-apexcharts의 height prop에 덮인다).
// 범례 글자 크기는 Apex responsive(창 너비 기준)와 같은 기준을 CSS 미디어 쿼리로도 건다
const CHART_AREA_CLASS =
  'h-96 md:h-[28rem] [&_.apexcharts-tooltip]:bg-transparent! [&_.apexcharts-tooltip]:border-0! [&_.apexcharts-tooltip]:shadow-none! max-sm:[&_.apexcharts-legend-text]:text-xs!'

function BenchmarkCharts() {
  const {
    data: benchmarks,
    isLoading: benchmarkLoading,
    error: benchmarkError,
    refetch,
  } = useBenchmarks({
    startDate: subYears(new Date(), 3),
    endDate: new Date(),
  })

  const {
    data: monthlySeries,
    isLoading: portfolioLoading,
    isError: portfolioError,
    isFetching: portfolioFetching,
    refetch: refetchPortfolios,
  } = useMonthlySeries({
    portfolio: PORTFOLIO_PRESETS.map((preset) =>
      // 프리셋 정보중 필요한 것만
      createPortfolioAssetPackage({
        name: preset.name,
        assets: preset.assets,
        rebalanceFrequency: preset.rebalanceFrequency,
      }),
    ),
    startDate: subYears(new Date(), 3),
    endDate: new Date(),
    initialAmount: 1000000,
  })

  // useMonthlySeries는 렌더마다 새 배열을 돌려준다. 그대로 쓰면 옵션이 매번 바뀌어
  // Apex가 다시 그리면서 범례 숨김 상태가 풀린다. 내용이 같으면 같은 참조를 쓴다
  const monthlySeriesKey = monthlySeries
    .map(
      (series) =>
        `${series.length}:${series.at(-1)?.year_month ?? ''}:${series.at(-1)?.cumulativeReturnsPercent ?? ''}`,
    )
    .join('|')
  const stableMonthlySeries = useMemo(
    () => monthlySeries,
    // 내용 서명으로만 갱신한다
    [monthlySeriesKey],
  )

  // 계열마다 스타일을 붙인다. 색·선 모양은 키로 정하므로 빈 계열을 빼도 밀리지 않는다
  const { chartSeries, tableSeries, missingNames } =
    useMemo(() => {
      const withData: ChartSeriesItem[] = []
      const all: ChartSeriesItem[] = []
      const missing: string[] = []

      // 벤치마크 디커당
      BENCHMARK_TICKERS.forEach((ticker) => {
        // 벤치마크가 없으면 안됨
        if (!benchmarks) return

        // 벤치마크 데이터에서 티커랑 매칭
        const tickerData = benchmarks
          .filter((benchmark) => benchmark.symbol === ticker)
          .sort((a, b) => a.year_month.localeCompare(b.year_month))

        if (tickerData.length === 0) {
          missing.push(ticker)
          all.push(createSeriesItem(ticker, ticker, 'benchmark', []))
          return
        }

        // 첫 값은 누적수익률에서 의미가 없음
        const baseVal = tickerData[0].close

        if (!baseVal || baseVal <= 0) {
          console.warn(`Invalid base price for ${ticker}:`, baseVal)
          missing.push(ticker)
          all.push(createSeriesItem(ticker, ticker, 'benchmark', []))
          return
        }

        // 누적 수익률을 구하고 월별로 표기
        const calculateCumulativeSeriesData = tickerData.map((data) => {
          const accumulateValue = (data.close - baseVal) / baseVal

          return {
            x: new Date(data.year_month + '-01').getTime(),
            y: accumulateValue * 100,
          }
        })

        const item = createSeriesItem(
          ticker,
          ticker,
          'benchmark',
          calculateCumulativeSeriesData,
        )
        withData.push(item)
        all.push(item)
      })

      // useMonthlySeries는 입력 프리셋 순서대로 돌려준다.
      stableMonthlySeries.forEach((series, index) => {
        const preset = PORTFOLIO_PRESETS[index]
        const item = createSeriesItem(
          preset.id,
          preset.name,
          'portfolio',
          series.map((data) => ({
            x: new Date(data.year_month + '-01').getTime(),
            y: data.cumulativeReturnsPercent,
          })),
        )
        all.push(item)
        if (item.data.length === 0) {
          missing.push(preset.name)
          return
        }
        withData.push(item)
      })

      return {
        chartSeries: withData,
        tableSeries: all,
        missingNames: missing,
      }
    }, [benchmarks, stableMonthlySeries])

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'line',
        toolbar: { show: false },
        zoom: { enabled: false },
        events: {
          // series[].hidden은 범례만 흐리게 하고 선은 그대로 그렸다(apexcharts 5.11, 브라우저 확인).
          // 그려진 뒤 숨김 대상 계열을 직접 숨긴다
          // 그리는 도중 차트가 파기되면(언마운트·key 변경) series가 null인 채로 mounted가 불린다
          // (apexcharts 5.11 Destroy.clear). 그때는 숨길 대상이 없으므로 건너뛴다
          mounted: (chart: {
            hideSeries: (name: string) => void
            series?: unknown
          }) => {
            if (!chart.series) return
            chartSeries
              .filter((item) => item.hidden)
              .forEach((item) => chart.hideSeries(item.name))
          },
        },
        accessibility: {
          description: buildAriaDescription(chartSeries),
        },
      },
      colors: chartSeries.map((item) => item.color),
      dataLabels: {
        enabled: false,
      },
      stroke: {
        width: chartSeries.map((item) => item.width),
        dashArray: chartSeries.map((item) => item.dashArray),
        curve: 'straight',
      },
      xaxis: {
        type: 'datetime',
        labels: {
          datetimeUTC: true,
          format: 'yyyy-MM',
        },
      },
      yaxis: {
        forceNiceScale: true,
        labels: {
          formatter: formatAxisPercent,
        },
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
        onItemClick: { toggleDataSeries: true },
        onItemHover: { highlightDataSeries: true },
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
            buildTooltipRows(monthMs, chartSeries, collapsed),
          )
        },
      },
      grid: {
        borderColor: '#e2e2e7',
        row: {
          colors: ['transparent', 'transparent'],
          opacity: 0,
        },
      },
    }),
    [chartSeries],
  )

  // options와 series는 반드시 같은 의존성(chartSeries)으로 함께 바뀌어야 한다.
  // 그래야 react-apexcharts가 updateOptions를 불러 숨김 상태를 유지한다.
  // series만 따로 바뀌면 updateSeries가 접힌 계열을 초기화해 숨긴 선이 다시 나타난다
  const apexSeries = useMemo(
    () =>
      chartSeries.map((item) => ({
        name: item.name,
        data: item.data,
      })),
    [chartSeries],
  )

  // 로딩·오류 중에는 늦게 도착한 포트폴리오 기간이 아니라 기본 문구를 보여 준다
  const period =
    (!benchmarkLoading && !benchmarkError && getSeriesPeriod(chartSeries)) ||
    '최근 3년'
  const notices = buildNotices({
    series: chartSeries,
    missingNames,
    portfoliosLoading: portfolioLoading,
  })
  const tableRows = buildTableRows(tableSeries)
  const lastMonth = chartSeries.length
    ? formatUtcMonth(Math.max(...chartSeries.map((item) => item.data.at(-1)!.x)))
    : undefined
  const hasHiddenSeries = chartSeries.some((item) => item.hidden)
  const chartLoading =
    benchmarkLoading || (portfolioLoading && chartSeries.length === 0)
  const showChart = !chartLoading && !benchmarkError && chartSeries.length > 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          {period} · 월별 누적 수익률(수정 종가, 배당 재투자 기준) · 각 선의
          첫 달을 0%로 둡니다
        </p>
        <p className="text-sm text-muted-foreground">
          점선은 시장 벤치마크, 실선은 추천 포트폴리오입니다. 포트폴리오는
          각 전략에 설정된 주기로 목표 비중에 맞춰 리밸런싱합니다. 운용보수는
          가격에 반영돼 있고 매매 수수료·세금은 반영하지 않습니다.
        </p>
      </div>

      <div className={CHART_AREA_CLASS}>
        {chartLoading ? (
          <div
            role="status"
            className="h-full w-full rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
          >
            <span className="sr-only">
              비교 차트 데이터를 불러오는 중입니다
            </span>
          </div>
        ) : benchmarkError ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
          >
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold text-foreground">
                차트 데이터를 불러올 수 없습니다
              </h3>
              <p className="text-sm text-muted-foreground">
                잠시 후 다시 시도해 주세요.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              다시 시도
            </Button>
          </div>
        ) : chartSeries.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card p-6 text-center">
            <h3 className="text-lg font-semibold text-foreground">
              표시할 데이터가 없습니다
            </h3>
            <p className="text-sm text-muted-foreground">
              {portfolioError
                ? '벤치마크 데이터를 찾지 못했습니다.'
                : '벤치마크와 추천 포트폴리오 데이터를 찾지 못했습니다.'}
            </p>
          </div>
        ) : (
          <LineChart
            // 기본 숨김은 mounted에서 적용한다. 포트폴리오가 늦게 도착해 계열 구성이
            // 바뀌면 차트를 새로 만들어 다시 적용되게 한다
            key={chartSeries.map((item) => item.key).join(',')}
            options={options}
            series={apexSeries}
            containerClass="w-full h-full"
          />
        )}
      </div>

      {portfolioError && (
        <div
          role="alert"
          className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold text-foreground">
              추천 포트폴리오 데이터를 불러올 수 없습니다
            </h3>
            <p className="text-sm text-muted-foreground">
              잠시 후 다시 시도해 주세요.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={portfolioFetching}
            onClick={() => refetchPortfolios()}
          >
            추천 포트폴리오 다시 시도
          </Button>
        </div>
      )}

      {notices.length > 0 && (
        <div className="flex flex-col gap-1">
          {notices.map((notice) => (
            <p key={notice} className="text-sm text-muted-foreground">
              {notice}
            </p>
          ))}
        </div>
      )}

      <Collapsible className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {showChart && (
            <p className="text-sm text-muted-foreground">
              범례의 이름을 누르면 해당 선을 숨기거나 다시 볼 수 있습니다.
              {hasHiddenSeries && ' 일부 포트폴리오는 처음에 숨겨져 있습니다.'}
            </p>
          )}
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="self-start shrink-0 data-[state=open]:[&>svg]:rotate-180"
            >
              표로 보기
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <BenchmarkReturnTable rows={tableRows} lastMonth={lastMonth} />
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

export default BenchmarkCharts
