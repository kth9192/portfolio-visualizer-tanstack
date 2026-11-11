import { describe, expect, it } from 'vitest'
import { formatMonthReturn, monthCellClass } from './returnsTableModel'

describe('formatMonthReturn', () => {
  it('소수 1자리, 부호를 붙인다', () => {
    expect(formatMonthReturn(0.0123)).toBe('+1.2%')
    expect(formatMonthReturn(-0.056)).toBe('-5.6%')
  })

  it('반올림해 0이면 부호 없이 0.0%', () => {
    expect(formatMonthReturn(0.0004)).toBe('0.0%')
    expect(formatMonthReturn(-0.0004)).toBe('0.0%')
  })
})

describe('monthCellClass', () => {
  it('크기에 따라 3단계, 0이면 배경 없음', () => {
    expect(monthCellClass(0.01)).toBe('bg-green-50')
    expect(monthCellClass(0.03)).toBe('bg-green-100')
    expect(monthCellClass(0.08)).toBe('bg-green-200')
    expect(monthCellClass(-0.01)).toBe('bg-red-50')
    expect(monthCellClass(-0.08)).toBe('bg-red-200')
    expect(monthCellClass(0.0004)).toBe('')
  })
})
