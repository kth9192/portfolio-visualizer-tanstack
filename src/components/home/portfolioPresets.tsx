import type { PortfolioPreset } from '#/interface/dto/portfolio'
import { PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import useGetEtfInfos from '#/lib/hooks/query/useGetEtfInfos'
import { useId } from 'react'
import { twMerge } from 'tailwind-merge'
import { riskTypeToKorean } from '#/interface/enum/riskType'
import CustomSpinner from '../spinner/customSpinner'
import CustomTooltip from '../tooltip/customTooltip'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { ArrowRight, Layers } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'

function PortfolioPresets() {
  const { data: etfInfos, isLoading } = useGetEtfInfos({})
  const loadingKey = useId()
  const navigate = useNavigate()

  const handlePresetClick = (preset: PortfolioPreset) => {
    navigate({ to: '/backtesting', search: { presetId: preset.id } })
  }

  return (
    <div className="flex flex-col w-full bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-2 mb-6">
        <Layers className="size-5 text-muted-foreground" />
        <h2 className="text-xl font-medium text-foreground tracking-tight">
          추천 포트폴리오
        </h2>
      </div>

      <ul>
        {PORTFOLIO_PRESETS.map((preset) => (
          <li
            key={preset.name}
            className="flex items-center justify-between p-2 border-b last:border-b-0 border-border"
          >
            <div className="flex items-center">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">{preset.name}</p>
                  <Badge
                    variant={
                      preset.riskType === 'VERY_LOW' || preset.riskType === 'LOW'
                        ? 'secondary'
                        : preset.riskType === 'MEDIUM'
                          ? 'outline'
                          : 'destructive'
                    }
                  >
                    {riskTypeToKorean(preset.riskType)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{preset.description}</p>
                <ul className="flex items-center gap-1 text-sm">
                  {preset.assets.map((asset) =>
                    isLoading ? (
                      <CustomSpinner key={`${loadingKey}-${asset.symbol}`} />
                    ) : (
                      <li key={asset.symbol} className="text-muted-foreground">
                        <CustomTooltip
                          contentClass="bg-black text-white p-2 rounded-md"
                          content={
                            <div className="flex flex-col gap-2">
                              <div>{asset.symbol}</div>
                              <div>
                                {
                                  etfInfos?.find(
                                    (item) => item.symbol === asset.symbol,
                                  )?.longName
                                }
                              </div>

                              {etfInfos
                                ?.find((item) => item.symbol === asset.symbol)
                                ?.holdings?.map((holding) => (
                                  <div key={holding.name}>{holding.name}</div>
                                ))}

                              {etfInfos
                                ?.find((item) => item.symbol === asset.symbol)
                                ?.sectors?.map((sector) => (
                                  <div key={sector.sectorName}>
                                    {sector.sectorName}
                                  </div>
                                ))}
                            </div>
                          }
                        >
                          [ {asset.symbol} ]
                        </CustomTooltip>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="hover:bg-muted text-primary w-10 h-10 group transition-all duration-200"
              aria-label="포트폴리오 분석 시작"
              onClick={() => handlePresetClick(preset)}
            >
              <ArrowRight className="size-6 group-hover:translate-x-0.5 transition-transform" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default PortfolioPresets
