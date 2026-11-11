import { APEX_TOOLTIP_RESET_CLASS } from '#/components/backtesting/backtestingChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import LineChart from '#/components/chart/lineChart'
import SectionTitle from '#/components/sectionTitle'
import { Button } from '#/components/ui/button'
import { useMemo, useState } from 'react'
import {
  ROLLING_WINDOWS,
  minMonthsFor,
  buildRollingOptions,
  toRollingItems,
} from './rollingCardModel'
import type { RollingMetric, RollingWindow } from './rollingCardModel'

const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

function RollingChart({
  series,
  span,
  metric,
  title,
}: {
  series: ChartSeriesItem[]
  span: RollingWindow
  metric: RollingMetric
  title: string
}) {
  const items = useMemo(
    () => toRollingItems(series, span, metric),
    [series, span, metric],
  )
  const options = useMemo(
    () => buildRollingOptions(items, span, metric),
    [items, span, metric],
  )
  const apexSeries = useMemo(
    () => items.map((item) => ({ name: item.name, data: item.data })),
    [items],
  )
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <div className={`h-56 w-full ${APEX_TOOLTIP_RESET_CLASS}`}>
        <LineChart
          // 창·계열 구성이 바뀌면 차트를 새로 만든다
          key={`${span}-${items.map((item) => item.key).join(',')}`}
          options={options}
          series={apexSeries}
          containerClass="w-full h-full"
        />
      </div>
    </div>
  )
}

// 롤링 수익률·변동성(2차 분석). 누적 수익률 차트의 계열(포트폴리오·ETF + 벤치마크)을 그대로 받는다
function RollingCard({
  series,
  months,
  status,
}: {
  series: ChartSeriesItem[]
  // 기간 개월 수(시작 달 제외). 창 + 12개월보다 짧으면 그 창을 고를 수 없다
  months: number
  status: 'loading' | 'error' | 'ready'
}) {
  const [span, setSpan] = useState<RollingWindow>(12)
  // 고른 창을 쓸 수 없는 기간이면 12개월로 보인다
  const active = months >= minMonthsFor(span) ? span : 12

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="롤링 수익률·변동성"
        info={
          <>
            <p>
              달마다 그 달까지 직전 12개월(또는 36개월) 동안의 연환산 수익률과
              변동성입니다. 언제 시작했느냐에 따라 결과가 얼마나 달랐는지 보여
              줍니다.
            </p>
            <p className="text-muted-foreground">
              계산은 성과 지표와 같은 규칙입니다(변동성 = 월 수익률 표준편차 ×
              √12). 점선은 같은 기간의 벤치마크입니다.
            </p>
          </>
        }
      />
      <div
        role="group"
        aria-label="롤링 기간"
        className="flex flex-wrap items-center gap-2"
      >
        {ROLLING_WINDOWS.map((value) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={active === value ? 'default' : 'outline'}
            aria-pressed={active === value}
            disabled={months < minMonthsFor(value)}
            onClick={() => setSpan(value)}
          >
            {value}개월
          </Button>
        ))}
      </div>

      {status === 'loading' ? (
        <div role="status" className={`h-56 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">롤링 지표를 계산하는 중입니다</span>
        </div>
      ) : months < minMonthsFor(12) ? (
        <p role="status" className="text-sm text-muted-foreground">
          기간이 {minMonthsFor(12)}개월보다 짧아 계산하지 않습니다.
        </p>
      ) : (
        <div className="grid gap-6">
          <RollingChart
            series={series}
            span={active}
            metric="return"
            title="연환산 수익률"
          />
          <RollingChart
            series={series}
            span={active}
            metric="volatility"
            title="연환산 변동성"
          />
        </div>
      )}
    </section>
  )
}

export default RollingCard
