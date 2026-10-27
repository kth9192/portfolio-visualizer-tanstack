import { describe, expect, it } from 'vitest'
import {
  dropSecondaryShareClasses,
  pickDisplayedRanking,
  rerank,
} from './marketShareClasses'

const row = (symbol: string, rank: number) => ({ symbol, rank })

describe('dropSecondaryShareClasses', () => {
  it('대표 티커가 있으면 다른 주식 종류를 뺀다', () => {
    const rows = [
      row('GOOGL', 3),
      row('GOOG', 5),
      row('BRK-A', 12),
      row('BRK-B', 13),
    ]
    expect(dropSecondaryShareClasses(rows).map((r) => r.symbol)).toEqual([
      'GOOGL',
      'BRK-B',
    ])
  })

  it('한쪽만 있으면 그대로 둔다', () => {
    const rows = [row('GOOG', 5), row('BRK-A', 12)]
    expect(dropSecondaryShareClasses(rows).map((r) => r.symbol)).toEqual([
      'GOOG',
      'BRK-A',
    ])
  })
})

describe('rerank', () => {
  it('원본 순서를 유지하고 빈 자리 없이 다시 매긴다', () => {
    const rows = [
      row('MSFT', 4),
      row('NVDA', 1),
      row('GOOGL', 3),
      row('AMZN', 6),
    ]
    expect(rerank(rows)).toEqual([
      row('NVDA', 1),
      row('GOOGL', 2),
      row('MSFT', 3),
      row('AMZN', 4),
    ])
  })
})

describe('pickDisplayedRanking', () => {
  it('같은 회사를 거른 뒤 상위 limit개를 채운다', () => {
    const rows = [
      row('NVDA', 1),
      row('GOOGL', 2),
      row('GOOG', 3),
      row('MSFT', 4),
      row('AMZN', 5),
    ]
    expect(pickDisplayedRanking(rows, 3)).toEqual([
      row('NVDA', 1),
      row('GOOGL', 2),
      row('MSFT', 3),
    ])
  })
})
