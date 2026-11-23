import { describe, expect, it } from 'vitest'
import {
  formatPortfolioPeriod,
  initialAmountLabel,
  portfolioDisplayName,
  portfolioLinkLabel,
  portfolioMetricsDisplay,
} from './portfolioListModel'

// 입출력 예시는 docs/design-review/m-3/02-designer.md 5.2절과 같다.

describe('portfolioMetricsDisplay (M)', () => {
  it.each([
    ['M1', 12.3456, 11234.5, '$11,234.50', '+12.35%', 'up', false],
    ['M2', -8.5, 9150, '$9,150.00', '-8.50%', 'down', false],
    ['M3', 0, 10000, '$10,000.00', '0.00%', 'flat', false],
    ['M4', 0.004, 10000.04, '$10,000.04', '0.00%', 'flat', false],
    ['M5', -0.004, 9999.96, '$9,999.96', '0.00%', 'flat', false],
    ['M6', 0.006, 10000.06, '$10,000.06', '+0.01%', 'up', false],
    ['M7', 0, 0, '-', '-', 'none', true],
    ['M8', NaN, 10000, '-', '-', 'none', true],
    ['M9', Infinity, 10000, '-', '-', 'none', true],
    ['M10', 123456.789, 1234567890, '$1,234,567,890.00', '+123,456.79%', 'up', false],
    ['M11', -100, 0, '$0.00', '-100.00%', 'down', false],
    ['M13', 5, NaN, '-', '+5.00%', 'up', false],
  ])(
    '%s: %d / %d',
    (_, totalReturn, finalAmount, amountText, returnText, direction, missing) => {
      expect(portfolioMetricsDisplay({ totalReturn, finalAmount })).toEqual({
        amountText,
        returnText,
        direction,
        missing,
      })
    },
  )

  it('M12: 값이 없으면 -', () => {
    expect(
      portfolioMetricsDisplay({ totalReturn: undefined, finalAmount: undefined }),
    ).toEqual({ amountText: '-', returnText: '-', direction: 'none', missing: true })
  })
})

describe('formatPortfolioPeriod (P)', () => {
  it.each([
    ['P1', new Date(2015, 0, 15), new Date(2024, 11, 31), '2015.01 ~ 2024.12'],
    ['P2', new Date(2024, 4, 1), new Date(2024, 4, 20), '2024.05 ~ 2024.05'],
    ['P3', null, new Date(2024, 11, 31), ''],
    ['P4', new Date('x'), new Date(2024, 11, 31), ''],
    ['P5', undefined, undefined, ''],
  ])('%s', (_, start, end, expected) => {
    expect(formatPortfolioPeriod(start, end)).toBe(expected)
  })
})

describe('initialAmountLabel (I)', () => {
  it('유한한 양수 적립액을 시작 금액 뒤에 보인다', () => {
    expect(initialAmountLabel(10000, 500)).toBe('초기 $10,000.00 · 매달 $500.00')
    for (const monthly of [0, -1, NaN, Infinity]) {
      expect(initialAmountLabel(10000, monthly)).toBe('초기 $10,000.00')
    }
  })

  it.each([
    ['I1', 10000, '초기 $10,000.00'],
    ['I2', 1000000000, '초기 $1,000,000,000.00'],
    ['I3', NaN, ''],
    ['I4', undefined, ''],
  ])('%s', (_, value, expected) => {
    expect(initialAmountLabel(value)).toBe(expected)
  })
})

describe('portfolioDisplayName / portfolioLinkLabel (L)', () => {
  const long = 'a'.repeat(100)
  it.each([
    ['L1', '3펀드 포트폴리오', '3펀드 포트폴리오', '3펀드 포트폴리오 상세 보기'],
    ['L2', '  내 포트  ', '내 포트', '내 포트 상세 보기'],
    ['L3', '', '이름 없음', '이름 없음 상세 보기'],
    ['L4', '   ', '이름 없음', '이름 없음 상세 보기'],
    ['L5', long, long, `${long} 상세 보기`],
  ])('%s', (_, name, displayName, linkLabel) => {
    expect(portfolioDisplayName(name)).toBe(displayName)
    expect(portfolioLinkLabel(name)).toBe(linkLabel)
  })
})
