import { formatWeightPercent } from '#/components/home/portfolioPresetsModel'
import type { BacktestPeriod, FollowupBacktests } from '#/lib/altBacktest'
import { formatContributionParam, formatMetrics, formatPeriodParams, formatWeightsParam } from '#/lib/altBacktest'
import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'

// 종목 하나(「VTI 60%」)는 줄을 나누지 않고, 종목 사이에서만 줄을 바꾼다
function Composition({ assets }: { assets: { symbol: string; weight: number }[] }) {
  return (
    <span className="block text-xs text-muted-foreground">
      {assets.map((asset, index) => (
        <Fragment key={asset.symbol}>
          {index > 0 && ' · '}
          <span className="whitespace-nowrap">
            {asset.symbol} {formatWeightPercent(asset.weight)}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

const COLUMNS = [
  { key: 'cagr', label: 'CAGR' },
  { key: 'mdd', label: 'MDD' },
  { key: 'volatility', label: '변동성' },
  { key: 'sharpe', label: '샤프' },
] as const

const cellClass = 'px-3 py-2 text-right tabular-nums whitespace-nowrap'
const labelClass = 'sticky left-0 min-w-36 bg-card px-3 py-2 text-left align-top'

// 후속 질문 답 아래의 대안 비교표. 숫자는 서버가 계산한 값이다(AI가 쓴 글이 아니다).
// 좁으면 표만 가로로 스크롤하고 첫 열을 고정한다(docs/research.md 「스타일 시스템」)
function AiBacktestTable({
  backtests,
  currentAssets,
  period,
  monthlyContribution,
}: {
  backtests: FollowupBacktests
  currentAssets: { symbol: string; weight: number }[]
  // 링크로 넘겨 백테스트 화면에서 같은 기간·리밸런싱으로 다시 돌릴 수 있게 한다
  period: BacktestPeriod
  monthlyContribution: number
}) {
  const original = formatMetrics(backtests.original)
  const periodParams = formatPeriodParams(period)
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">
        같은 기간·시작 금액·리밸런싱·적립액으로 앱이 계산한 값입니다. 매매 수수료·세금은 반영하지 않습니다.
      </p>
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">현재 포트폴리오와 대안 백테스트 비교</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className={`${labelClass} font-medium`}>
                구성
              </th>
              {COLUMNS.map((column) => (
                <th key={column.key} scope="col" className={`${cellClass} font-medium`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border">
              <th scope="row" className={`${labelClass} font-normal`}>
                <span className="block font-medium text-foreground">현재</span>
                <Composition assets={currentAssets} />
              </th>
              {COLUMNS.map((column) => (
                <td key={column.key} className={cellClass}>
                  {original[column.key]}
                </td>
              ))}
            </tr>
            {backtests.alternatives.map((alt, index) => {
              const label = `대안 ${index + 1}`
              const metrics = alt.metrics ? formatMetrics(alt.metrics) : null
              return (
                <tr key={label} className="border-b border-border last:border-b-0">
                  <th scope="row" className={`${labelClass} font-normal`}>
                    <span className="block font-medium text-foreground">{label}</span>
                    <Composition assets={alt.assets} />
                    {metrics && (
                      <Link
                        to="/backtesting"
                        search={{
                          weights: formatWeightsParam(alt.assets),
                          ...periodParams,
                          contribution: formatContributionParam(monthlyContribution),
                        }}
                        className="whitespace-nowrap text-xs text-foreground underline underline-offset-2"
                        aria-label={`${label} 비중으로 백테스트 열기`}
                      >
                        이 비중으로 백테스트
                      </Link>
                    )}
                  </th>
                  {metrics ? (
                    COLUMNS.map((column) => (
                      <td key={column.key} className={cellClass}>
                        {metrics[column.key]}
                      </td>
                    ))
                  ) : (
                    <td colSpan={COLUMNS.length} className="px-3 py-2 text-left text-xs text-muted-foreground">
                      계산하지 못했습니다: {alt.error}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AiBacktestTable
