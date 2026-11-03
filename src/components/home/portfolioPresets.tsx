import { PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import { Badge } from '../ui/badge'
import { ArrowRight, Layers } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import {
  ASSET_BAR_FILL_CLASS,
  ASSET_SWATCH_CLASS,
  RISK_LEVEL_COUNT,
  buildWeightBar,
  formatWeightPercent,
  presetLinkLabel,
  riskDisplay,
  sortByRiskAsc,
  sortByWeightDesc,
} from './portfolioPresetsModel'

const RISK_DOTS = Array.from({ length: RISK_LEVEL_COUNT }, (_, index) => index)

function PortfolioPresets() {
  return (
    <div className="flex flex-col w-full bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-2 mb-6">
        <Layers className="size-5 text-muted-foreground" />
        <h2 className="text-xl font-medium text-foreground tracking-tight">
          추천 포트폴리오
        </h2>
      </div>

      <ul className="divide-y divide-border">
        {sortByRiskAsc(PORTFOLIO_PRESETS).map((preset) => {
          const risk = riskDisplay(preset.riskType)
          const assets = sortByWeightDesc(preset.assets)

          return (
            <li
              key={preset.id}
              className="group relative flex items-center justify-between gap-3 rounded-lg p-3 transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="text-base font-medium text-foreground">
                    {/* after로 행 전체를 클릭 영역으로 넓힌다. 둥근 모서리를 주면 모서리 클릭이 빠지므로 각지게 둔다 */}
                    <Link
                      to="/backtesting"
                      search={{ presetId: preset.id }}
                      aria-label={presetLinkLabel(preset.name)}
                      className="text-foreground outline-none after:absolute after:inset-0"
                    >
                      {preset.name}
                    </Link>
                  </h3>
                  <Badge
                    variant="outline"
                    role="img"
                    aria-label={risk.ariaLabel}
                    className="gap-1.5"
                  >
                    <span aria-hidden="true" className="flex items-center gap-0.5">
                      {RISK_DOTS.map((index) => (
                        <span
                          key={index}
                          className={
                            index < risk.level
                              ? 'size-2 rounded-full bg-foreground'
                              : 'size-2 rounded-full border border-muted-foreground'
                          }
                        />
                      ))}
                    </span>
                    {risk.label}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {preset.description}
                </p>
                {/* 비중은 아래 칩이 글로 알려 주므로 막대는 장식으로 둔다 */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 6"
                  preserveAspectRatio="none"
                  className="h-1.5 w-full max-w-xs"
                >
                  {buildWeightBar(assets).map((segment) => (
                    <rect
                      key={segment.symbol}
                      x={segment.x}
                      width={segment.width}
                      height={6}
                      className={ASSET_BAR_FILL_CLASS[segment.colorIndex]}
                    />
                  ))}
                </svg>
                <ul
                  aria-label="구성 종목과 비중"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {assets.map((asset, index) => (
                    <li
                      key={asset.symbol}
                      className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground"
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${ASSET_SWATCH_CLASS[index % ASSET_SWATCH_CLASS.length]}`}
                      />
                      <span className="font-medium">{asset.symbol}</span>
                      <span className="text-muted-foreground">
                        {formatWeightPercent(asset.weight)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <ArrowRight
                aria-hidden="true"
                className="size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default PortfolioPresets
