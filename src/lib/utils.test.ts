import { describe, expect, it } from 'vitest'
import {
  directionOf,
  formatSignedPercent,
  formatSignedUsd,
  formatUsd,
  formatUsdCompact,
} from './utils'

// 입출력 예시는 docs/design-review/h-2/04-designer.md 9절 표(F·S·P 행)와 같다.

describe('formatUsd', () => {
  it.each([
    ['F1', 701.61, '$701.61'],
    ['F2', 1234.5, '$1,234.50'],
    ['F3', 1234567.891, '$1,234,567.89'],
    ['F4', 1234, '$1,234.00'],
    ['F5', 0, '$0.00'],
    ['F6', -0.004, '$0.00'],
    ['F7', -1234.5, '-$1,234.50'],
    ['F8', 999.999, '$1,000.00'],
    ['F9', 0.1 + 0.2, '$0.30'],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatUsd(input)).toBe(expected)
  })

  it('F10: 값이 없으면 -', () => {
    expect(formatUsd(undefined)).toBe('-')
    expect(formatUsd(null)).toBe('-')
    expect(formatUsd(NaN)).toBe('-')
    expect(formatUsd(Infinity)).toBe('-')
  })
})

describe('formatUsdCompact', () => {
  it.each([
    [4851234567890, '$4.85T'],
    [419885514752, '$419.89B'],
    [999995000000, '$1.00T'],
    [950000000, '$950.00M'],
  ])('%d → %s', (input, expected) => {
    expect(formatUsdCompact(input)).toBe(expected)
  })

  it('값이 없으면 -', () => {
    expect(formatUsdCompact(undefined)).toBe('-')
    expect(formatUsdCompact(null)).toBe('-')
    expect(formatUsdCompact(NaN)).toBe('-')
  })
})

describe('formatSignedUsd', () => {
  it.each([
    ['S1', 7.82, '+$7.82'],
    ['S2', -7.82, '-$7.82'],
    ['S3', -0.01, '-$0.01'],
    ['S4', 0.004, '$0.00'],
    ['S5', -0.004, '$0.00'],
    ['S6', 0, '$0.00'],
    ['S7', 1234567.891, '+$1,234,567.89'],
    ['S8', -1234567.891, '-$1,234,567.89'],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatSignedUsd(input)).toBe(expected)
  })

  it('S9: 값이 없으면 -', () => {
    expect(formatSignedUsd(undefined)).toBe('-')
  })
})

describe('formatSignedPercent', () => {
  it.each([
    ['P1', (-7.82 / 709.43) * 100, '-1.10%'],
    ['P2', (7.3 / 605.1) * 100, '+1.21%'],
    ['P3', 0, '0.00%'],
    ['P4', 0.004, '0.00%'],
    ['P5', -0.004, '0.00%'],
    ['P6', 100, '+100.00%'],
    ['P7', -100, '-100.00%'],
    ['P8', 12.3456, '+12.35%'],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatSignedPercent(input)).toBe(expected)
  })

  it('P9: 값이 없으면 -', () => {
    expect(formatSignedPercent(undefined)).toBe('-')
    expect(formatSignedPercent(NaN)).toBe('-')
  })
})

describe('directionOf', () => {
  it.each([
    ['+12.35%', 'up'],
    ['-8.50%', 'down'],
    ['0.00%', 'flat'],
    ['-', 'flat'],
    ['$0.00', 'flat'],
  ])('%s', (text, expected) => {
    expect(directionOf(text)).toBe(expected)
  })
})
