import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import SectionTitle from '#/components/sectionTitle'
import { monthlyReturnRows } from '#/lib/finance/analysis'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
} from '#/lib/utils'
import { useMemo } from 'react'
import { formatMonthReturn, monthCellClass } from './returnsTableModel'

const MONTH_LABELS = Array.from({ length: 12 }, (_, index) => `${index + 1}월`)
const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

// 연·월 수익률 표(docs/design/portfolio-analysis.md A-2). 좁으면 표만 가로로 스크롤하고 연도 열은 고정한다
function ReturnsTable({
  points,
  status,
}: {
  points: PortfolioSimulationMonthData[]
  status: 'loading' | 'error' | 'ready'
}) {
  const rows = useMemo(() => monthlyReturnRows(points), [points])

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="연·월 수익률"
        info={
          <>
            <p>월말 가치 기준 수익률입니다.</p>
            <p className="text-muted-foreground">
              첫 달은 매수한 달이라 비웁니다. 연간은 직전 해 마지막 달(첫 해는
              시작 달) 대비이고, 12개월이 안 되는 해는 달 수를 함께 적습니다.
            </p>
          </>
        }
      />

      {status === 'loading' ? (
        <div role="status" className={`h-40 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">연·월 수익률을 계산하는 중입니다</span>
        </div>
      ) : points.length < 2 ? (
        <p role="status" className="text-sm text-muted-foreground">
          기간이 짧아 계산하지 않습니다.
        </p>
      ) : (
        <div className="@container">
          <div
            role="region"
            aria-label="연·월 수익률 표"
            tabIndex={0}
            className="relative overflow-x-auto rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <table className="w-full min-w-[46rem] @3xl:min-w-0 border-separate border-spacing-0.5 text-sm tabular-nums">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-card px-2 py-1.5 text-left text-xs font-normal text-muted-foreground"
                  >
                    연도
                  </th>
                  {MONTH_LABELS.map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="px-1 py-1.5 text-center text-xs font-normal text-muted-foreground"
                    >
                      {label}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right text-xs font-normal text-muted-foreground"
                  >
                    연간
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const annualText = row.annual
                    ? formatSignedPercent(row.annual.return * 100)
                    : '—'
                  return (
                    <tr key={row.year}>
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-card px-2 py-1.5 text-left font-medium text-foreground"
                      >
                        {row.year}
                      </th>
                      {row.months.map((ratio, index) =>
                        ratio === null ? (
                          <td
                            key={MONTH_LABELS[index]}
                            className="px-1 py-1.5 text-center text-muted-foreground"
                          >
                            —
                          </td>
                        ) : (
                          <td
                            key={MONTH_LABELS[index]}
                            className={`px-1 py-1.5 text-center text-foreground ${monthCellClass(ratio)}`}
                          >
                            {formatMonthReturn(ratio)}
                          </td>
                        ),
                      )}
                      <td className="px-2 py-1.5 text-right">
                        <span
                          className={`font-medium ${row.annual ? DIRECTION_TEXT_CLASS[directionOf(annualText)] : 'text-muted-foreground'}`}
                        >
                          {annualText}
                        </span>
                        {row.annual && row.annual.months < 12 && (
                          <span className="block text-xs text-muted-foreground">
                            ({row.annual.months}개월)
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default ReturnsTable
