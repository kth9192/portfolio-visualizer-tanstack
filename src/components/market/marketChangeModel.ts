import type { MarketRanking } from '#/interface/dto/market'
import { twColor } from '#/lib/resource'
import type { TwColorKey } from '#/lib/resource'
import { formatSignedPercent } from '#/lib/utils'

// 전 거래일 대비 가격 변동(%). 두 스냅샷의 regularMarketPrice로 계산한다.
// 전 거래일 순위에 없던 종목(신규 진입)은 비교할 가격이 없어 빠진다
export const buildPriceChangeMap = (
  current: MarketRanking[],
  yesterday: MarketRanking[],
): Map<string, number> => {
  const prevPrice = new Map(yesterday.map((item) => [item.symbol, item.regularMarketPrice]))
  const result = new Map<string, number>()
  current.forEach((item) => {
    const prev = prevPrice.get(item.symbol)
    if (prev === undefined || prev <= 0) return
    result.set(item.symbol, ((item.regularMarketPrice - prev) / prev) * 100)
  })
  return result
}

interface Tone {
  fill: TwColorKey
  text: TwColorKey
  // 범례 견본(Tailwind 클래스, 인라인 style 금지)과 문구
  swatchClass: string
  label: string
}

// 경계는 >5, >2, >0, 0, <0, <-2, <-5. 글자색은 흰 배경 대비 4.5:1 이상이 되게 고른다
export const TREEMAP_TONES = {
  up3: { fill: 'green-700', text: 'white', swatchClass: 'bg-green-700', label: '+5% 초과' },
  up2: { fill: 'green-400', text: 'gray-900', swatchClass: 'bg-green-400', label: '+2% ~ +5%' },
  up1: { fill: 'green-200', text: 'gray-900', swatchClass: 'bg-green-200', label: '0% ~ +2%' },
  flat: { fill: 'gray-500', text: 'white', swatchClass: 'bg-muted-foreground', label: '0%' },
  down1: { fill: 'red-200', text: 'gray-900', swatchClass: 'bg-red-200', label: '-2% ~ 0%' },
  down2: { fill: 'red-400', text: 'gray-900', swatchClass: 'bg-red-400', label: '-5% ~ -2%' },
  down3: { fill: 'red-700', text: 'white', swatchClass: 'bg-red-700', label: '-5% 미만' },
} satisfies Record<string, Tone>

export type ToneKey = keyof typeof TREEMAP_TONES

// 보이는 문자열과 색이 어긋나지 않게 소수 둘째 자리로 반올림한 값으로 판정한다
export const toneOf = (pct: number): ToneKey => {
  const value = Number(pct.toFixed(2))
  if (value > 5) return 'up3'
  if (value > 2) return 'up2'
  if (value > 0) return 'up1'
  if (value === 0) return 'flat'
  if (value < -5) return 'down3'
  if (value < -2) return 'down2'
  return 'down1'
}

// 작은 타일은 글자가 잘리거나 눕지 않게 줄인다. 비율은 타일 면적(시가총액 비중)이다
export const LABEL_FULL_SHARE = 0.03
export const LABEL_SYMBOL_SHARE = 0.012

export const treemapLabel = (symbol: string, pct: number, share: number): string[] => {
  if (share >= LABEL_FULL_SHARE) return [symbol, formatSignedPercent(pct)]
  if (share >= LABEL_SYMBOL_SHARE) return [symbol]
  return ['']
}

export interface TreemapPoint {
  x: string
  y: number
  fillColor: string
  meta: {
    shortName: string | undefined
    change: number
    currentPrice: number
    marketCap: number
    share: number
  }
}

export interface TreemapModel {
  points: TreemapPoint[]
  labelColors: string[]
  total: number
  counts: { up: number; down: number; flat: number }
  best: TreemapPoint | undefined
  worst: TreemapPoint | undefined
}

export const buildTreemapModel = (
  current: MarketRanking[],
  yesterday: MarketRanking[],
): TreemapModel => {
  const changes = buildPriceChangeMap(current, yesterday)
  const compared = current.filter((item) => changes.has(item.symbol))
  const capSum = compared.reduce((sum, item) => sum + Number(item.marketCap), 0)

  const points = compared
    .map((item) => {
      const change = changes.get(item.symbol) ?? 0
      return {
        x: item.symbol,
        y: Number(item.marketCap) / 100000000,
        fillColor: twColor(TREEMAP_TONES[toneOf(change)].fill),
        meta: {
          shortName: item.shortName,
          change,
          currentPrice: item.regularMarketPrice,
          marketCap: Number(item.marketCap),
          share: capSum > 0 ? Number(item.marketCap) / capSum : 0,
        },
      }
    })
    .sort((a, b) => Math.abs(b.meta.change) - Math.abs(a.meta.change))

  const counts = { up: 0, down: 0, flat: 0 }
  points.forEach((point) => {
    const tone = toneOf(point.meta.change)
    if (tone === 'flat') counts.flat += 1
    else if (tone.startsWith('up')) counts.up += 1
    else counts.down += 1
  })
  const byChange = [...points].sort((a, b) => b.meta.change - a.meta.change)

  return {
    points,
    labelColors: points.map((point) => twColor(TREEMAP_TONES[toneOf(point.meta.change)].text)),
    total: current.length,
    counts,
    best: byChange.at(0),
    worst: byChange.at(-1),
  }
}

export const buildTreemapDescription = (model: TreemapModel): string => {
  const { points, counts, best, worst } = model
  const parts = [
    `시가총액 상위 ${points.length}개 종목의 전 거래일 대비 가격 변동.`,
    `상승 ${counts.up}개, 하락 ${counts.down}개, 보합 ${counts.flat}개.`,
  ]
  if (best && worst) {
    parts.push(
      `가장 많이 오른 종목 ${best.x} ${formatSignedPercent(best.meta.change)}, 가장 많이 내린 종목 ${worst.x} ${formatSignedPercent(worst.meta.change)}.`,
    )
  }
  parts.push('전체 값은 시가총액 순위 표의 등락률 열에서 확인할 수 있습니다.')
  return parts.join(' ')
}
