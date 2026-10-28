import { describe, expect, it } from 'vitest'
import { distributeEqually, isFullyAllocated } from './portfolioBuilderModel'

describe('균등 배분', () => {
  it('나머지는 앞 종목부터 1%p씩 더해 합이 정확히 100이다', () => {
    expect(distributeEqually(3)).toEqual([34, 33, 33])
    expect(distributeEqually(7)).toEqual([15, 15, 14, 14, 14, 14, 14])
    expect(distributeEqually(4)).toEqual([25, 25, 25, 25])
    for (let n = 1; n <= 10; n++) {
      expect(distributeEqually(n).reduce((a, b) => a + b, 0)).toBe(100)
    }
  })

  it('종목이 없으면 빈 배열이다', () => {
    expect(distributeEqually(0)).toEqual([])
  })

  it('비율로 바꾼 균등 배분은 합계 100%로 판정된다', () => {
    for (let n = 1; n <= 10; n++) {
      const total = distributeEqually(n).reduce((a, b) => a + b / 100, 0)
      expect(isFullyAllocated(total)).toBe(true)
    }
    expect(isFullyAllocated(0.99)).toBe(false)
  })
})
