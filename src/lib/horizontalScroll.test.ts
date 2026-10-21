import { describe, expect, it } from 'vitest'
import { getPageStep, getScrollEdges } from './horizontalScroll'

// 입출력 예시는 docs/design-review/m-2/02-designer.md 9절과 같다.

describe('getScrollEdges (9.1)', () => {
  it.each([
    ['E1', 0, 1664, 688, false, true],
    ['E2', 300, 1664, 688, true, true],
    ['E3', 976, 1664, 688, true, false],
    ['E4', 975.5, 1664, 688, true, false],
    ['E5', 975, 1664, 688, true, false],
    ['E6', 974.9, 1664, 688, true, true],
    ['E7', 0.5, 1664, 688, false, true],
    ['E8', 1, 1664, 688, false, true],
    ['E9', 1.1, 1664, 688, true, true],
    ['E10', 0, 688, 688, false, false],
    ['E11', 0, 600, 688, false, false],
    ['E12', 1121, 1464, 343, true, false],
    ['E13', -0.5, 1664, 688, false, true],
  ])(
    '%s: scrollLeft %d',
    (_, scrollLeft, scrollWidth, clientWidth, canScrollLeft, canScrollRight) => {
      expect(getScrollEdges({ scrollLeft, scrollWidth, clientWidth })).toEqual({
        canScrollLeft,
        canScrollRight,
      })
    },
  )
})

describe('getPageStep (9.2)', () => {
  it.each([
    ['P1', 343, 280, 16, 296],
    ['P2', 688, 320, 16, 672],
    ['P3', 1136, 320, 16, 1008],
    ['P4', 656, 320, 16, 672],
    ['P5', 655, 320, 16, 336],
    ['P6', 300, 320, 16, 336],
    ['P7', 0, 320, 16, 336],
    ['P8', 343, 280, 0, 280],
    ['P9', 343, 0, 16, 343],
  ])('%s: %d / %d + %d → %d', (_, clientWidth, itemWidth, gap, expected) => {
    expect(getPageStep(clientWidth, itemWidth, gap)).toBe(expected)
  })
})
