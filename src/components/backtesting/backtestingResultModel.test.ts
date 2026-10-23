import { describe, expect, it } from 'vitest'
import { getBacktestingResultStatus } from './backtestingResultModel'

const completed = {
  isLoading: false,
  isError: false,
  hasData: true,
  canSimulate: true,
  pointCount: 2,
}

describe('백테스트 결과 상태', () => {
  it('미실행과 조회 후 빈 결과를 구분한다', () => {
    expect(
      getBacktestingResultStatus({
        ...completed,
        hasData: false,
        pointCount: 0,
      }),
    ).toBe('idle')
    expect(getBacktestingResultStatus({ ...completed, pointCount: 0 })).toBe(
      'empty',
    )
  })

  it('한 달의 가격만 있으면 분석 가능한 결과로 취급하지 않는다', () => {
    expect(getBacktestingResultStatus({ ...completed, pointCount: 1 })).toBe(
      'insufficient',
    )
    expect(getBacktestingResultStatus(completed)).toBe('ready')
  })

  it('이전 데이터가 있어도 재조회 중이거나 실패했으면 저장 가능한 상태가 아니다', () => {
    expect(getBacktestingResultStatus({ ...completed, isLoading: true })).toBe(
      'loading',
    )
    expect(getBacktestingResultStatus({ ...completed, isError: true })).toBe(
      'error',
    )
  })

  it('잘못된 비중으로 시뮬레이션이 중단된 경우를 데이터 없음으로 오인하지 않는다', () => {
    expect(
      getBacktestingResultStatus({
        ...completed,
        canSimulate: false,
        pointCount: 0,
      }),
    ).toBe('idle')
  })
})
