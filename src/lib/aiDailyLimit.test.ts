import { describe, expect, it } from 'vitest'
import { parseDailyLimit } from './aiDailyLimit'

describe('parseDailyLimit', () => {
  it('0 이상 정수만 받는다', () => {
    expect(parseDailyLimit('400')).toBe(400)
    expect(parseDailyLimit(' 400 ')).toBe(400)
    expect(parseDailyLimit('0')).toBe(0)
  })

  it.each([undefined, '', '  ', '-1', '1.5', '1e3', 'abc', '99999999999999999999'])(
    '%s는 설정 오류(null)',
    (raw) => {
      expect(parseDailyLimit(raw)).toBeNull()
    },
  )
})
