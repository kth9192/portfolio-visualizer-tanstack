import { describe, expect, it } from 'vitest'
import {
  describeAllocationGap,
  describePie,
  distributeEqually,
  isFullyAllocated,
  parseWeightInput,
  PIE_COLOR_KEYS,
  roundPercent,
} from './portfolioBuilderModel'
import { twColor } from '#/lib/resource'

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

describe('비중 표시·입력', () => {
  it('부동소수점 꼬리를 소수 둘째 자리에서 자른다', () => {
    expect(roundPercent(0.07 * 100)).toBe(7)
    expect(roundPercent(33.333333)).toBe(33.33)
  })

  it('총 비중 옆에 남은·초과 비중을 글자로 보이고, 100%면 비운다', () => {
    expect(describeAllocationGap(0.6)).toBe('남은 40%')
    expect(describeAllocationGap(1.2)).toBe('20% 초과')
    expect(describeAllocationGap(0.34 + 0.33 + 0.33)).toBeNull()
  })

  it('빈 칸은 0%, 숫자가 아니면 무시한다', () => {
    expect(parseWeightInput('')).toBe(0)
    expect(parseWeightInput('12.5')).toBe(12.5)
    expect(parseWeightInput('-')).toBeNull()
  })
})

describe('비중 파이', () => {
  it('색 10개는 서로 다르고 앞 6개는 Home 포트폴리오 색이다', () => {
    const colors = PIE_COLOR_KEYS.map((key) => twColor(key))
    expect(new Set(colors).size).toBe(10)
    expect(PIE_COLOR_KEYS.slice(0, 6)).toEqual([
      'sky-600',
      'orange-600',
      'purple-700',
      'cyan-700',
      'amber-700',
      'pink-700',
    ])
  })

  it('스크린리더 요약에 종목과 비중을 적는다', () => {
    expect(
      describePie([
        { label: 'VTI', value: 60 },
        { label: 'BND', value: 40.004 },
      ]),
    ).toBe('포트폴리오 비중: VTI 60%, BND 40%')
  })
})
