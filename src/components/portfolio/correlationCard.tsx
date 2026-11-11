import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import SectionTitle from '#/components/sectionTitle'
import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import { useMemo } from 'react'
import {
  assetReturns,
  benchmarkReturns,
  correlationCellClass,
  correlationMatrix,
  formatCorrelation,
} from './riskRelationModel'

const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

// 상관관계 행렬(3차 분석). 종목끼리와 벤치마크(VTI·QQQ)의 월 수익률 상관.
// 종목은 최대 10개라 화면에서 바로 계산한다. 좁으면 표만 가로로 스크롤하고 첫 열은 고정한다(연·월 수익률 표와 같다)
function CorrelationCard({
  prices,
  symbols,
  series,
  firstMonth,
  lastMonth,
  status,
}: {
  prices: EtfPriceMonthlyDTO[]
  symbols: readonly string[]
  // 누적 수익률 차트의 계열. 벤치마크만 쓴다
  series: ChartSeriesItem[]
  firstMonth: string | undefined
  lastMonth: string | undefined
  status: 'loading' | 'error' | 'ready'
}) {
  const items = useMemo(() => {
    if (!firstMonth || !lastMonth) return []
    const assets = assetReturns(prices, symbols, firstMonth, lastMonth)
    // 종목에 이미 있는 벤치마크(예: VTI)는 한 번만 둔다
    const benchmarks = benchmarkReturns(series).filter(
      (benchmark) =>
        !symbols.some((symbol) => benchmark.label.startsWith(`${symbol} `)),
    )
    return [...assets, ...benchmarks]
  }, [prices, symbols, series, firstMonth, lastMonth])
  const matrix = useMemo(() => correlationMatrix(items), [items])

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="상관관계"
        info={
          <>
            <p>
              두 종목의 월 수익률이 얼마나 같이 움직였는지입니다. 1에 가까우면
              함께 오르내리고, 0 근처나 음수면 서로 덜 닮아 분산 효과가 큽니다.
            </p>
            <p className="text-muted-foreground">
              누적 수익률 차트와 같은 기간의 월 수익률(수정 종가)로 계산합니다.
              0.7 이상은 진하게, 0.4 이상은 연하게 칠합니다.
            </p>
          </>
        }
      />

      {status === 'loading' ? (
        <div role="status" className={`h-40 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">상관관계를 계산하는 중입니다</span>
        </div>
      ) : items.length < 2 ? (
        <p role="status" className="text-sm text-muted-foreground">
          비교할 종목이 부족해 계산하지 않습니다.
        </p>
      ) : (
        <div
          role="region"
          aria-label="상관관계 표"
          tabIndex={0}
          className="relative overflow-x-auto rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <table className="border-separate border-spacing-0.5 text-sm tabular-nums">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-card px-2 py-1.5 text-left text-xs font-normal text-muted-foreground"
                >
                  <span className="sr-only">종목</span>
                </th>
                {items.map((item) => (
                  <th
                    key={item.label}
                    scope="col"
                    className="min-w-16 px-2 py-1.5 text-center text-xs font-normal text-muted-foreground"
                  >
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((row, i) => (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 whitespace-nowrap bg-card px-2 py-1.5 text-left font-medium text-foreground"
                  >
                    {row.label}
                  </th>
                  {matrix[i].map((value, j) => (
                    <td
                      key={items[j].label}
                      className={`rounded px-2 py-1.5 text-center ${
                        i === j
                          ? 'text-muted-foreground'
                          : correlationCellClass(value)
                      }`}
                    >
                      {formatCorrelation(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default CorrelationCard
