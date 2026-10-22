import { RiskType, riskTypeToKorean } from '#/interface/enum/riskType'

// 추천 포트폴리오 행의 표기 규칙.
// 근거: docs/design-review/h-5/02-designer.md (5.3·6.2·8·9절), 결정 docs/decisions.md 2026-10-20

const weightFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
})

// 0~1 비율 → `60%`, `12.5%`. 유효하지 않거나 음수면 '-'
export const formatWeightPercent = (
  weight: number | null | undefined,
): string => {
  if (typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0) {
    return '-'
  }
  // Math.abs: 반올림 결과가 -0이 되어 '-0%'로 나오는 것을 막는다
  return `${weightFormat.format(Math.abs(weight * 100))}%`
}

const RISK_LEVEL: Record<RiskType, number> = {
  [RiskType.VERY_LOW]: 1,
  [RiskType.LOW]: 2,
  [RiskType.MEDIUM]: 3,
  [RiskType.HIGH]: 4,
  [RiskType.VERY_HIGH]: 5,
}

export const RISK_LEVEL_COUNT = 5

// 위험도는 색이 아니라 채운 점 수(1~5)와 라벨로 구분한다
export const riskDisplay = (riskType: RiskType) => {
  const level = RISK_LEVEL[riskType]
  const label = riskTypeToKorean(riskType)
  return {
    level,
    label,
    ariaLabel: `위험도 ${RISK_LEVEL_COUNT}단계 중 ${level}단계, ${label}`,
  }
}

export const presetLinkLabel = (name: string) => `${name} 백테스트 시작`

// 칩은 비중이 큰 종목부터 보인다. 원본 배열은 바꾸지 않고, 같은 비중은 원래 순서를 지킨다
export const sortByWeightDesc = <T extends { weight: number }>(assets: readonly T[]) =>
  [...assets].sort((a, b) => b.weight - a.weight)

// 추천 포트폴리오는 위험도가 낮은 것부터 보인다(데이터 순서는 차트 색 배정에 쓰이므로 바꾸지 않는다)
export const sortByRiskAsc = <T extends { riskType: RiskType }>(presets: readonly T[]) =>
  [...presets].sort((a, b) => RISK_LEVEL[a.riskType] - RISK_LEVEL[b.riskType])
