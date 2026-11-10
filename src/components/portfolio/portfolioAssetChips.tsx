import {
  formatWeightPercent,
  sortByWeightDesc,
} from '#/components/home/portfolioPresetsModel'
import { Link } from '@tanstack/react-router'

const CHIP_CLASS =
  'rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground'

// 구성 종목 칩(VTI 60%). Home 내 포트폴리오 목록과 같은 모양, 비중 큰 순.
// linkToEtf면 칩이 ETF 상세 링크가 된다(포트폴리오 상세만. 목록은 항목 전체가 링크라 중첩하지 않는다)
function PortfolioAssetChips({
  assets,
  linkToEtf = false,
}: {
  assets: readonly { id?: string; symbol: string; weight: number }[]
  linkToEtf?: boolean
}) {
  if (assets.length === 0) {
    return <p className="text-sm text-muted-foreground">구성 종목 없음</p>
  }
  return (
    <ul
      aria-label="구성 종목과 비중"
      className="flex flex-wrap items-center gap-1.5"
    >
      {sortByWeightDesc(assets).map((asset) => (
        <li key={asset.id ?? asset.symbol}>
          {linkToEtf ? (
            <Link
              to="/etf/$symbol"
              params={{ symbol: asset.symbol }}
              aria-label={`${asset.symbol} ${formatWeightPercent(asset.weight)}, ETF 상세 보기`}
              className={`${CHIP_CLASS} inline-block transition-colors hover:border-primary hover:text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/50`}
            >
              <span className="font-medium">{asset.symbol}</span>{' '}
              <span className="text-muted-foreground">
                {formatWeightPercent(asset.weight)}
              </span>
            </Link>
          ) : (
            <span className={`${CHIP_CLASS} inline-block`}>
              <span className="font-medium">{asset.symbol}</span>{' '}
              <span className="text-muted-foreground">
                {formatWeightPercent(asset.weight)}
              </span>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

export default PortfolioAssetChips
