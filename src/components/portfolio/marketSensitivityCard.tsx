import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import SectionTitle from '#/components/sectionTitle'
import { CHART_TABLE_HEAD_CLASS } from '#/components/tableStyles'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
} from '#/lib/utils'
import { useMemo } from 'react'
import {
  benchmarkReturns,
  portfolioReturns,
  sensitivityRows,
} from './riskRelationModel'

const SKELETON_CLASS =
  'rounded-xl bg-muted animate-pulse motion-reduce:animate-none'

// 시장 민감도(3차 분석): 벤치마크 대비 Beta·Alpha·R². 누적 수익률 차트와 같은 기간의 월 수익률 회귀
function MarketSensitivityCard({
  points,
  series,
  status,
  subject = '포트폴리오',
}: {
  points: PortfolioSimulationMonthData[]
  // 누적 수익률 차트의 계열. 벤치마크만 쓴다(ETF 상세는 자기 자신인 벤치마크가 이미 빠져 있다)
  series: ChartSeriesItem[]
  status: 'loading' | 'error' | 'ready'
  subject?: string
}) {
  const rows = useMemo(
    () => sensitivityRows(portfolioReturns(points), benchmarkReturns(series)),
    [points, series],
  )

  // 오류는 누적 수익률 카드가 재시도와 함께 이미 보인다
  if (status === 'error') return null

  const ready = rows.filter((row) => row.result !== null)

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title="시장 민감도"
        info={
          <>
            <p>
              베타는 벤치마크가 1% 움직일 때 이 {subject}가 평균 몇 %
              움직였는지입니다(1보다 크면 더 크게). 알파는 그 민감도로 설명되지
              않는 연간 초과 수익, R²는 움직임 중 벤치마크로 설명되는
              비율입니다.
            </p>
            <p className="text-muted-foreground">
              같은 기간 월 수익률의 회귀로 계산합니다. 알파는 무위험 수익률 0
              기준(샤프 비율과 같음)이며, 12개월 미만이면 계산하지 않습니다.
            </p>
          </>
        }
      />

      {status === 'loading' ? (
        <div role="status" className={`h-24 w-full ${SKELETON_CLASS}`}>
          <span className="sr-only">시장 민감도를 계산하는 중입니다</span>
        </div>
      ) : ready.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          {rows.length === 0
            ? '벤치마크 데이터가 없어 계산하지 않습니다.'
            : '기간이 12개월보다 짧아 계산하지 않습니다.'}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={CHART_TABLE_HEAD_CLASS}>기준</TableHead>
              <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>
                베타
              </TableHead>
              <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>
                알파(연)
              </TableHead>
              <TableHead className={`text-right ${CHART_TABLE_HEAD_CLASS}`}>
                R²
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ready.map(({ label, result }) => {
              const alphaText = formatSignedPercent(result!.alpha * 100)
              return (
                <TableRow key={label}>
                  <TableHead scope="row" className="font-normal">
                    {label}
                  </TableHead>
                  {/* 베타·R²는 크기 지표라 방향색을 쓰지 않는다. 알파는 초과 수익이라 방향색 */}
                  <TableCell className="text-right tabular-nums">
                    {result!.beta.toFixed(2)}
                  </TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${DIRECTION_TEXT_CLASS[directionOf(alphaText)]}`}
                  >
                    {alphaText}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {result!.r2.toFixed(2)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

export default MarketSensitivityCard
