import { describe, expect, it } from 'vitest'
import { describeReturnLineChart } from './lineChartDescription'

describe('describeReturnLineChart', () => {
  it('D1 마지막 값 기준, 큰 값부터', () => {
    expect(
      describeReturnLineChart('누적 수익률', [
        { name: 'Portfolio', data: [{ x: 1, y: 0 }, { x: 2, y: 14.8 }] },
        { name: 'VTI (벤치마크)', data: [{ x: 1, y: 0 }, { x: 2, y: 20.123 }] },
      ]),
    ).toBe('누적 수익률 선 차트. 마지막 시점 기준 VTI (벤치마크) +20.12%, Portfolio +14.80%.')
  })

  it('D2 끝의 빈 값은 건너뛰고 앞의 유효한 값을 쓴다', () => {
    expect(
      describeReturnLineChart('누적 수익률', [
        { name: 'Portfolio', data: [{ x: 1, y: -3 }, { x: 2, y: null }] },
      ]),
    ).toBe('누적 수익률 선 차트. 마지막 시점 기준 Portfolio -3.00%.')
  })

  it('D3 값이 없으면 설정하지 않는다', () => {
    expect(describeReturnLineChart('누적 수익률', [{ name: 'Portfolio', data: [] }])).toBeUndefined()
  })
})
