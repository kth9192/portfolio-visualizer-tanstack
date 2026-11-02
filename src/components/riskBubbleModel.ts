import { formatWeightPercent, sortByWeightDesc } from '#/components/home/portfolioPresetsModel'
import { PIE_COLOR_KEYS } from '#/components/backtesting/portfolioBuilderModel'
import { twColor } from '#/lib/resource'
import { formatSignedPercent } from '#/lib/utils'

// 리스크-수익률 버블 차트 표시 규칙(docs/design/portfolio.md D-3)

export const PORTFOLIO_BUBBLE_LABEL = '내 포트폴리오'

// sky 계열은 차트에서 「내 포트폴리오」 색이라 종목 점에는 쓰지 않는다
const ASSET_COLOR_KEYS = PIE_COLOR_KEYS.filter((key) => key !== 'sky-600')

// 버블은 진한 채움 위에 글자를 쓴다. 흰 글자가 4.5:1을 넘으면 흰색, 아니면 어두운 글자
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const pickLabelColor = (fill: string) =>
  contrastRatio(fill, twColor('white')) >= 4.5 ? twColor('white') : twColor('gray-900')

export interface BubblePoint {
  label: string
  // 퍼센트 단위(13.9 → 13.9%)
  annualizedReturn: number
  annualizedRisk: number
  weight: number
  color: string
  labelColor: string
  isPortfolio: boolean
}

// 축 눈금이 정수 %가 되도록 범위를 step(5%p, 40%를 넘으면 10%p)의 배수로 올린다
export const axisStep = (maxAbs: number) => (maxAbs > 40 ? 10 : 5)

const roundUp = (value: number, step: number) =>
  Math.max(step, Math.ceil((value * 1.25) / step) * step)

export interface AxisRange {
  min: number
  max: number
  tickAmount: number
}

export const buildAxisRange = (values: number[], allowNegative: boolean): AxisRange => {
  const finite = values.filter(Number.isFinite)
  const maxValue = Math.max(0, ...finite)
  const minValue = Math.min(0, ...finite)
  const step = axisStep(Math.max(maxValue, Math.abs(minValue)))
  const max = roundUp(maxValue, step)
  const min = allowNegative && minValue < 0 ? -roundUp(Math.abs(minValue), step) : 0
  return { min, max, tickAmount: Math.round((max - min) / step) }
}

export const buildBubblePoints = (
  assets: readonly { symbol: string; weight: number; annualizedReturn: number; annualizedRisk: number }[],
  portfolio: { cagr: number; volatility: number } | null,
): BubblePoint[] => {
  const points: BubblePoint[] = sortByWeightDesc(assets).map((asset, index) => ({
    label: asset.symbol,
    annualizedReturn: asset.annualizedReturn,
    annualizedRisk: asset.annualizedRisk,
    weight: asset.weight,
    color: twColor(ASSET_COLOR_KEYS[index % ASSET_COLOR_KEYS.length]),
    labelColor: pickLabelColor(twColor(ASSET_COLOR_KEYS[index % ASSET_COLOR_KEYS.length])),
    isPortfolio: false,
  }))
  if (portfolio) {
    points.push({
      label: PORTFOLIO_BUBBLE_LABEL,
      annualizedReturn: portfolio.cagr * 100,
      annualizedRisk: portfolio.volatility * 100,
      weight: 1,
      // 차트의 sky-600보다 한 단계 진하게: 흰 글자 대비를 확보한다
      color: twColor('sky-700'),
      labelColor: pickLabelColor(twColor('sky-700')),
      isPortfolio: true,
    })
  }
  return points
}

// 버블 크기: 비중에 단조 증가(정확한 비례는 약속하지 않는다, 부제는 「비중이 클수록 큼」)
export const bubbleSize = (weight: number) => Math.sqrt(Math.sqrt(weight))

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const formatRisk = (value: number) => `${value.toFixed(2)}%`

export const bubbleTooltipHtml = (point: BubblePoint) => `
  <div class="flex flex-col gap-1 rounded-lg border border-border bg-card p-3 text-sm text-foreground">
    <p class="font-medium">${escapeHtml(point.label)}</p>
    ${point.isPortfolio ? '' : `<p>비중 ${formatWeightPercent(point.weight)}</p>`}
    <p>연환산 수익률 ${formatSignedPercent(point.annualizedReturn)}</p>
    <p>변동성(연간) ${formatRisk(point.annualizedRisk)}</p>
  </div>
`

export const buildBubbleDescription = (points: BubblePoint[]) =>
  [
    '리스크-수익률 버블 차트.',
    ...points.map(
      (point) =>
        `${point.label}${point.isPortfolio ? '' : ` 비중 ${formatWeightPercent(point.weight)}`}, 연환산 수익률 ${formatSignedPercent(point.annualizedReturn)}, 변동성 ${formatRisk(point.annualizedRisk)}.`,
    ),
  ].join(' ')
