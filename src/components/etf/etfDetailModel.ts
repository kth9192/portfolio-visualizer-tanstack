import { formatSharpe, formatVolatility } from '#/components/performanceTiles'
import type { PerformanceTexts } from '#/components/performanceTiles'
import type { EtfDetailDTO } from '#/interface/dto/etf'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'
import { formatSignedPercent, formatUsd, formatUsdCompact } from '#/lib/utils'

// ETF 하나를 100% 담은 포트폴리오로 계산한다. 「이 금액을 넣었다면」으로 최종 금액을 보인다
export const ETF_INITIAL_AMOUNT = 10_000

// 성과 타일 문구. 백테스트 결과와 같은 계산·표기(portfolioMetrics.tsx). 두 달 미만이면 null
export function buildEtfMetricTexts(
  points: PortfolioSimulationMonthData[],
  initialAmount = ETF_INITIAL_AMOUNT,
): PerformanceTexts | null {
  if (points.length < 2) return null
  const { cagr, mdd, volatility, sharpRatio } =
    calculateMonthlyPortfolioMetrics(
      points.map((point) => 1 + point.cumulativeReturn),
    )
  const last = points[points.length - 1]
  return {
    totalReturn: formatSignedPercent(last.cumulativeReturn * 100),
    mdd: formatSignedPercent(mdd * 100),
    cagr: formatSignedPercent(cagr * 100),
    finalAmount: formatUsd(last.portfolioValue),
    initialAmount: formatUsd(initialAmount),
    volatility: formatVolatility(volatility),
    sharpe: formatSharpe(sharpRatio),
  }
}

// 기본 정보 줄. 값이 없는 항목은 뺀다(운용보수는 DB에 값이 없어 아예 두지 않는다)
export function buildEtfFacts(
  detail: EtfDetailDTO,
): { label: string; value: string }[] {
  const facts = [
    { label: '분류', value: detail.category },
    { label: '운용사', value: detail.fundFamily },
    {
      label: '총자산',
      value:
        detail.totalAssets === null
          ? null
          : formatUsdCompact(detail.totalAssets),
    },
    {
      label: '상장일',
      value: detail.inceptionDate?.replaceAll('-', '.') ?? null,
    },
  ]
  return facts.filter(
    (fact): fact is { label: string; value: string } => !!fact.value,
  )
}
