import { useMemo } from 'react'
import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import { portfolioAssetsSchema } from '#/interface/schema/portfolio'
import type {
  PortfolioAssetReqDTO,
  PortfolioSettingReqDTO,
  PortfolioSimulationMonthData,
} from '#/interface/dto/portfolio'
import {
  buildMonthlyPriceMap,
  simulateMonthlyPortfolio,
} from '#/lib/finance/simulation'

interface UsePortfolioSimulationMonthlyProps {
  data: EtfPriceMonthlyDTO[] | undefined
  initialAmount: number
  monthlyContribution?: number
  setting: PortfolioSettingReqDTO
  assets: PortfolioAssetReqDTO[]
}

// 백테스트·상세 화면의 월간 시뮬레이션. 계산은 src/lib/finance/simulation.ts 한 곳에 있다
function usePortfolioSimulationMonthly({
  data,
  initialAmount,
  monthlyContribution = 0,
  setting,
  assets,
}: UsePortfolioSimulationMonthlyProps): PortfolioSimulationMonthData[] {
  return useMemo(() => {
    if (!data?.length || !portfolioAssetsSchema.safeParse(assets).success) return []
    return simulateMonthlyPortfolio({
      priceMap: buildMonthlyPriceMap(data),
      assets,
      initialAmount,
      monthlyContribution,
      rebalanceFrequency: setting.rebalanceFrequency,
    })
  }, [data, initialAmount, monthlyContribution, setting, assets])
}

export default usePortfolioSimulationMonthly
