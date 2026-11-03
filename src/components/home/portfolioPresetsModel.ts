import { RiskType, riskTypeToKorean } from '#/interface/enum/riskType'
import type { PIE_COLOR_KEYS } from '#/components/backtesting/portfolioBuilderModel'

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

// 구성 비중 막대·칩 색점. 백테스트 비중 파이와 같은 순서(PIE_COLOR_KEYS)라 같은 종목이 같은 색이 된다.
// 프리셋 데이터는 비중 큰 순으로 적어 두므로 파이 순서와 비중 순서가 같다.
// Tailwind가 클래스를 찾을 수 있게 문자열을 그대로 적는다
export const ASSET_SWATCH_CLASS = [
  'bg-chart-1',
  'bg-chart-2',
  'bg-chart-3',
  'bg-chart-4',
  'bg-chart-5',
  'bg-chart-6',
  'bg-chart-7',
  'bg-chart-8',
  'bg-chart-9',
  'bg-chart-10',
] as const satisfies readonly `bg-${(typeof PIE_COLOR_KEYS)[number]}`[]

export const ASSET_BAR_FILL_CLASS = [
  'fill-chart-1',
  'fill-chart-2',
  'fill-chart-3',
  'fill-chart-4',
  'fill-chart-5',
  'fill-chart-6',
  'fill-chart-7',
  'fill-chart-8',
  'fill-chart-9',
  'fill-chart-10',
] as const satisfies readonly `fill-${(typeof PIE_COLOR_KEYS)[number]}`[]

const BAR_GAP = 0.8

// 비중 막대 조각(0~100 좌표). 조각 사이에 BAR_GAP만큼 틈을 둔다
export const buildWeightBar = (assets: readonly { symbol: string; weight: number }[]) => {
  const total = assets.reduce((sum, asset) => sum + Math.max(asset.weight, 0), 0)
  if (total <= 0) return []
  const usable = 100 - BAR_GAP * (assets.length - 1)
  let x = 0
  return assets.map((asset, index) => {
    const width = (Math.max(asset.weight, 0) / total) * usable
    const segment = { symbol: asset.symbol, x, width, colorIndex: index % ASSET_SWATCH_CLASS.length }
    x += width + BAR_GAP
    return segment
  })
}
