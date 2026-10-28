import { describe, expect, it } from 'vitest'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  createRunInput,
  getPeriodPresetRange,
  isSameRunInput,
  matchPeriodPreset,
} from './backtestingRunModel'

const base = {
  assets: [
    { symbol: 'VTI', weight: 0.6, shares: 0 },
    { symbol: 'BND', weight: 0.4, shares: 0 },
  ],
  initialAmount: 10000,
  setting: {
    startDate: new Date(2023, 9, 1),
    endDate: new Date(2026, 8, 1),
    rebalanceFrequency: RebalanceFrequency.MONTHLY,
  },
}

describe('실행 입력 비교', () => {
  it('스냅샷은 원본을 바꿔도 따라 바뀌지 않는다', () => {
    const values = structuredClone(base)
    const run = createRunInput(values)
    values.assets[0].weight = 0.5
    values.setting.startDate.setFullYear(2020)
    expect(run.assets[0].weight).toBe(0.6)
    expect(run.setting.startDate.getFullYear()).toBe(2023)
  })

  it('결과에 영향을 주는 입력이 하나라도 다르면 다르다고 본다', () => {
    const run = createRunInput(base)
    expect(isSameRunInput(run, createRunInput(base))).toBe(true)
    expect(isSameRunInput(run, { ...base, initialAmount: 20000 })).toBe(false)
    expect(
      isSameRunInput(run, {
        ...base,
        assets: [base.assets[0], { ...base.assets[1], weight: 0.3 }],
      }),
    ).toBe(false)
    expect(
      isSameRunInput(run, { ...base, assets: base.assets.slice(0, 1) }),
    ).toBe(false)
    expect(
      isSameRunInput(run, {
        ...base,
        setting: { ...base.setting, endDate: new Date(2026, 7, 1) },
      }),
    ).toBe(false)
    expect(
      isSameRunInput(run, {
        ...base,
        setting: {
          ...base.setting,
          rebalanceFrequency: RebalanceFrequency.QUARTERLY,
        },
      }),
    ).toBe(false)
  })
})

describe('기간 프리셋', () => {
  const today = new Date(2026, 9, 28)

  it('종료는 지난달 1일, 시작은 그보다 N년 전이다', () => {
    expect(getPeriodPresetRange(3, today)).toEqual({
      startDate: new Date(2023, 8, 1),
      endDate: new Date(2026, 8, 1),
    })
    expect(getPeriodPresetRange('max', today).startDate).toEqual(
      new Date(2000, 0, 1),
    )
  })

  it('현재 기간과 같은 프리셋을 찾고, 직접 고친 기간은 null이다', () => {
    const { startDate, endDate } = getPeriodPresetRange(5, today)
    expect(matchPeriodPreset(startDate, endDate, today)).toBe(5)
    expect(matchPeriodPreset(new Date(2024, 0, 1), endDate, today)).toBeNull()
  })
})
