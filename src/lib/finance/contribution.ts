import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { calculateMoneyWeightedReturn } from '#/lib/finance/metrics'

// 적립식 요약(투자자가 겪은 돈의 흐름). 성과 지표(CAGR·MDD 등)는 입금 효과를 뺀 값이라 여기 숫자와 다르다
export interface ContributionSummary {
  // 매달 적립액
  monthly: number
  // 적립한 횟수(첫 달 제외)
  months: number
  // 넣은 원금 합계
  invested: number
  // 마지막 달 평가 금액
  finalValue: number
  // 평가 금액 - 원금
  gain: number
  // 원금 대비 수익률(비율)
  gainRate: number
  // 금액가중수익률(연). 계산할 수 없으면 null
  irr: number | null
}

// 적립액이 0 이하이거나 점이 2개 미만이면 null(일시불은 요약을 보이지 않는다)
export function buildContributionSummary(
  points: PortfolioSimulationMonthData[],
  monthlyContribution: number,
): ContributionSummary | null {
  if (monthlyContribution <= 0 || points.length < 2) return null
  const last = points[points.length - 1]
  const invested = last.invested ?? 0
  const finalValue = last.portfolioValue
  return {
    monthly: monthlyContribution,
    months: points.length - 1,
    invested,
    finalValue,
    gain: finalValue - invested,
    gainRate: finalValue / invested - 1,
    irr: calculateMoneyWeightedReturn(
      points.map((p) => ({ contribution: p.contribution ?? 0, portfolioValue: p.portfolioValue })),
    ),
  }
}
