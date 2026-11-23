import { MetricTile } from '#/components/performanceTiles'
import type { ContributionSummary as ContributionSummaryData } from '#/lib/finance/contribution'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
  formatUsd,
} from '#/lib/utils'

function ContributionSummary({ summary }: { summary: ContributionSummaryData }) {
  const gainText = formatSignedPercent(summary.gainRate * 100)
  const irrText = summary.irr === null ? '—' : formatSignedPercent(summary.irr * 100)

  return (
    <section aria-label="적립식 요약" className="mt-4 flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        위 지표는 입금 효과를 뺀 운용 성과입니다. 아래는 실제로 넣은 돈 기준입니다.
      </p>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MetricTile
          name="넣은 원금"
          value={formatUsd(summary.invested)}
          description={`시작 금액 + 매달 ${formatUsd(summary.monthly)} × ${summary.months}회`}
        />
        <MetricTile
          name="평가 금액"
          value={formatUsd(summary.finalValue)}
          description="마지막 달 기준"
        />
        <MetricTile
          name="원금 대비"
          value={gainText}
          description="평가 금액 ÷ 넣은 원금"
          valueClass={DIRECTION_TEXT_CLASS[directionOf(gainText)]}
        />
        <MetricTile
          name="투자자 수익률 (IRR)"
          value={irrText}
          description="넣은 시점과 금액을 반영한 연 수익률"
          valueClass={DIRECTION_TEXT_CLASS[directionOf(irrText)]}
        />
      </dl>
    </section>
  )
}

export default ContributionSummary
