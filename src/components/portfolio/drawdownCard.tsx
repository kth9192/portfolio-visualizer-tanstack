import { APEX_TOOLTIP_RESET_CLASS } from '#/components/backtesting/backtestingChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import LineChart from '#/components/chart/lineChart'
import SectionTitle from '#/components/sectionTitle'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { maxDrawdown } from '#/lib/finance/analysis'
import { useMemo } from 'react'
import {
  buildDrawdownOptions,
  drawdownSummary,
  toDrawdownItems,
} from './drawdownCardModel'

const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

// 낙폭(docs/design/portfolio-analysis.md A-1). 값은 차트와 같은 월별 시뮬레이션으로 계산한다
function DrawdownCard({
  points,
  series,
  status,
}: {
  points: PortfolioSimulationMonthData[]
  // 누적 수익률 차트의 계열(포트폴리오 + 벤치마크)
  series: ChartSeriesItem[]
  status: 'loading' | 'error' | 'ready'
}) {
  const drawdown = useMemo(() => maxDrawdown(points), [points])
  const items = useMemo(() => toDrawdownItems(series), [series])
  const summary = useMemo(
    () => (drawdown ? drawdownSummary(drawdown) : null),
    [drawdown],
  )
  const options = useMemo(
    () =>
      buildDrawdownOptions(
        items,
        summary
          ? `월별 고점 대비 하락률 영역 차트. 최대 낙폭 ${summary.depthText}, ${summary.periodText}.`
          : '월별 고점 대비 하락률 영역 차트. 고점 아래로 내려간 달이 없습니다.',
      ),
    [items, summary],
  )
  const apexSeries = useMemo(
    () => items.map((item) => ({ name: item.name, data: item.data })),
    [items],
  )

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  const tooShort = status === 'ready' && points.length < 2

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="낙폭"
        info={
          <>
            <p>
              달마다 그때까지의 최고점보다 몇 % 아래에 있었는지 보여 줍니다.
            </p>
            <p className="text-muted-foreground">
              회복은 고점 가치를 처음 다시 넘은 달이고, 기간은 고점 달부터
              셉니다. 점선은 같은 기간의 벤치마크입니다.
            </p>
          </>
        }
      />

      {status === 'loading' ? (
        <div role="status" className={`h-56 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">낙폭을 계산하는 중입니다</span>
        </div>
      ) : tooShort ? (
        <p role="status" className="text-sm text-muted-foreground">
          기간이 짧아 계산하지 않습니다.
        </p>
      ) : (
        <>
          {summary ? (
            <p className="text-sm text-foreground">
              최대 낙폭{' '}
              <span className="font-medium text-red-700">
                {summary.depthText}
              </span>
              <span className="text-muted-foreground">
                {' '}
                · {summary.periodText}
              </span>
            </p>
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              이 기간에는 고점 아래로 내려간 달이 없습니다.
            </p>
          )}
          {summary && (
            <div className={`h-56 w-full ${APEX_TOOLTIP_RESET_CLASS}`}>
              <LineChart
                // 벤치마크가 늦게 도착해 계열 구성이 바뀌면 차트를 새로 만든다
                key={items.map((item) => item.key).join(',')}
                type="area"
                options={options}
                series={apexSeries}
                containerClass="w-full h-full"
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default DrawdownCard
