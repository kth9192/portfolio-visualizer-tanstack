import { describe, expect, it } from 'vitest'
import type { MarketRanking } from '#/interface/dto/market'
import { twColor } from '#/lib/resource'
import {
  TREEMAP_TONES,
  buildPriceChangeMap,
  buildTreemapDescription,
  buildTreemapModel,
  toneOf,
  treemapLabel,
} from './marketChangeModel'

const ranking = (symbol: string, price: number, marketCap: number, rank = 1): MarketRanking =>
  ({ symbol, regularMarketPrice: price, marketCap, rank, change: 0 }) as unknown as MarketRanking

// WCAG 상대 휘도 대비
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('toneOf', () => {
  it('경계는 반올림한 값으로 판정한다', () => {
    expect(toneOf(5.01)).toBe('up3')
    expect(toneOf(5)).toBe('up2')
    expect(toneOf(0.004)).toBe('flat')
    expect(toneOf(-0.004)).toBe('flat')
    expect(toneOf(-2.5)).toBe('down2')
    expect(toneOf(-5.01)).toBe('down3')
    expect(toneOf(-1)).toBe('down1')
  })
})

describe('TREEMAP_TONES', () => {
  it('7단계 모두 타일과 글자 대비가 4.5:1 이상이다', () => {
    Object.values(TREEMAP_TONES).forEach((tone) => {
      expect(contrast(twColor(tone.fill), twColor(tone.text))).toBeGreaterThanOrEqual(4.5)
    })
  })
})

describe('treemapLabel', () => {
  it('타일 비율에 따라 라벨을 줄인다', () => {
    expect(treemapLabel('AAPL', -1.234, 0.05)).toEqual(['AAPL', '-1.23%'])
    expect(treemapLabel('KO', 1.36, 0.02)).toEqual(['KO'])
    expect(treemapLabel('MA', 0.36, 0.01)).toEqual([''])
  })
})

describe('buildPriceChangeMap', () => {
  it('전 거래일 가격 대비 변동률이고, 전날 없던 종목은 뺀다', () => {
    const map = buildPriceChangeMap(
      [ranking('AAPL', 101, 1), ranking('NEW', 10, 1)],
      [ranking('AAPL', 100, 1)],
    )
    expect(map.get('AAPL')).toBeCloseTo(1)
    expect(map.has('NEW')).toBe(false)
  })
})

describe('buildTreemapModel', () => {
  const model = buildTreemapModel(
    [ranking('A', 110, 300), ranking('B', 95, 100), ranking('C', 100, 100), ranking('NEW', 1, 50)],
    [ranking('A', 100, 300), ranking('B', 100, 100), ranking('C', 100, 100)],
  )

  it('비중·글자색·개수를 계산한다', () => {
    expect(model.points.map((p) => p.x)).toEqual(['A', 'B', 'C'])
    expect(model.points[0].meta.share).toBeCloseTo(0.6)
    expect(model.labelColors).toEqual([twColor('white'), twColor('gray-900'), twColor('white')])
    expect(model.total).toBe(4)
    expect(model.counts).toEqual({ up: 1, down: 1, flat: 1 })
  })

  it('접근성 설명에 개수와 최대·최소 종목이 들어간다', () => {
    expect(buildTreemapDescription(model)).toBe(
      '시가총액 상위 3개 종목의 전 거래일 대비 가격 변동. 상승 1개, 하락 1개, 보합 1개. 가장 많이 오른 종목 A +10.00%, 가장 많이 내린 종목 B -5.00%. 전체 값은 시가총액 순위 표의 등락률 열에서 확인할 수 있습니다.',
    )
  })
})
