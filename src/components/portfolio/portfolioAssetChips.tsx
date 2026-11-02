import {
  formatWeightPercent,
  sortByWeightDesc,
} from '#/components/home/portfolioPresetsModel'

// 구성 종목 칩(VTI 60%). Home 내 포트폴리오 목록과 같은 모양, 비중 큰 순
function PortfolioAssetChips({
  assets,
}: {
  assets: readonly { id?: string; symbol: string; weight: number }[]
}) {
  if (assets.length === 0) {
    return <p className="text-sm text-muted-foreground">구성 종목 없음</p>
  }
  return (
    <ul aria-label="구성 종목과 비중" className="flex flex-wrap items-center gap-1.5">
      {sortByWeightDesc(assets).map((asset) => (
        <li
          key={asset.id ?? asset.symbol}
          className="rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground"
        >
          <span className="font-medium">{asset.symbol}</span>{' '}
          <span className="text-muted-foreground">{formatWeightPercent(asset.weight)}</span>
        </li>
      ))}
    </ul>
  )
}

export default PortfolioAssetChips
