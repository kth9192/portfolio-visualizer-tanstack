import { describe, expect, it } from 'vitest'
import { fromUtcCalendarDate, toUtcCalendarDate, utcYearMonth } from './calendarDate'

// 시간대와 무관하게 성립해야 하므로 로컬 생성자로 입력을 만들고 UTC/로컬 필드로 비교한다.

describe('toUtcCalendarDate', () => {
  it.each([
    ['C1 월초 자정', new Date(2021, 0, 1), '2021-01-01T00:00:00.000Z'],
    ['C2 하루 중간 시각', new Date(2024, 1, 29, 23, 59, 59), '2024-02-29T00:00:00.000Z'],
    ['C3 연말', new Date(2025, 11, 31, 0, 0, 1), '2025-12-31T00:00:00.000Z'],
  ])('%s', (_, input, expected) => {
    expect(toUtcCalendarDate(input).toISOString()).toBe(expected)
  })
})

describe('fromUtcCalendarDate', () => {
  it.each([
    ['R1 Date', new Date('2021-01-01T00:00:00.000Z'), [2021, 0, 1]],
    ['R2 문자열', '2024-02-29T00:00:00.000Z', [2024, 1, 29]],
  ])('%s', (_, input, [y, m, d]) => {
    const result = fromUtcCalendarDate(input)
    expect([result.getFullYear(), result.getMonth(), result.getDate()]).toEqual([y, m, d])
    expect([result.getHours(), result.getMinutes()]).toEqual([0, 0])
  })

  it('R3 왕복하면 같은 로컬 달력 날짜', () => {
    const local = new Date(2020, 11, 1)
    expect(fromUtcCalendarDate(toUtcCalendarDate(local))).toEqual(local)
  })
})

describe('utcYearMonth', () => {
  it.each([
    ['U1 UTC 자정', new Date('2025-10-01T00:00:00.000Z'), '2025-10'],
    ['U2 KST 자정(UTC 전날)', new Date('2025-09-30T15:00:00.000Z'), '2025-09'],
    ['U3 문자열', '2026-10-21T00:00:00.000Z', '2026-10'],
  ])('%s', (_, input, expected) => {
    expect(utcYearMonth(input)).toBe(expected)
  })

  it('U4 로컬 달력 날짜를 toUtcCalendarDate로 바꾸면 같은 년월', () => {
    expect(utcYearMonth(toUtcCalendarDate(new Date(2025, 9, 1)))).toBe('2025-10')
  })
})
