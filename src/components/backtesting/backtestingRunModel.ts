import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { startOfMonth, subMonths, subYears } from 'date-fns'

// 결과는 실행 버튼을 누른 순간의 입력으로 고정한다(docs/design/backtesting.md 4절 결정 13-b).
// 이름·설명은 결과에 영향이 없으므로 넣지 않는다
export interface BacktestingRunInput {
  assets: Array<{ symbol: string; weight: number; shares: number }>
  initialAmount: number
  setting: {
    startDate: Date
    endDate: Date
    rebalanceFrequency: RebalanceFrequency
  }
}

export function createRunInput(
  values: BacktestingRunInput,
): BacktestingRunInput {
  return {
    assets: values.assets.map((asset) => ({ ...asset })),
    initialAmount: values.initialAmount,
    setting: {
      startDate: new Date(values.setting.startDate),
      endDate: new Date(values.setting.endDate),
      rebalanceFrequency: values.setting.rebalanceFrequency,
    },
  }
}

export function isSameRunInput(
  a: BacktestingRunInput,
  b: BacktestingRunInput,
): boolean {
  return (
    a.initialAmount === b.initialAmount &&
    a.setting.rebalanceFrequency === b.setting.rebalanceFrequency &&
    a.setting.startDate.getTime() === b.setting.startDate.getTime() &&
    a.setting.endDate.getTime() === b.setting.endDate.getTime() &&
    a.assets.length === b.assets.length &&
    a.assets.every(
      (asset, index) =>
        asset.symbol === b.assets[index].symbol &&
        asset.weight === b.assets[index].weight,
    )
  )
}

export type PeriodPreset = 1 | 3 | 5 | 'max'

export const PERIOD_PRESETS: Array<{ value: PeriodPreset; label: string }> = [
  { value: 1, label: '1년' },
  { value: 3, label: '3년' },
  { value: 5, label: '5년' },
  { value: 'max', label: '최대' },
]

export const DEFAULT_PERIOD_PRESET: PeriodPreset = 3

// 연도 선택의 가장 이른 해(yearSelect.tsx)와 같다. 실제 계산은 모든 종목에 가격이 있는 달부터 시작한다
const MAX_START = new Date(2000, 0, 1)

// 이번 달은 월 데이터가 다 차지 않았으므로 종료는 지난달 1일이다
export function getPeriodPresetRange(
  preset: PeriodPreset,
  today: Date = new Date(),
): { startDate: Date; endDate: Date } {
  const endDate = startOfMonth(subMonths(today, 1))
  const startDate = preset === 'max' ? MAX_START : subYears(endDate, preset)
  return { startDate, endDate }
}

export function matchPeriodPreset(
  startDate: Date,
  endDate: Date,
  today: Date = new Date(),
): PeriodPreset | null {
  return (
    PERIOD_PRESETS.find(({ value }) => {
      const range = getPeriodPresetRange(value, today)
      return (
        range.startDate.getTime() === startDate.getTime() &&
        range.endDate.getTime() === endDate.getTime()
      )
    })?.value ?? null
  )
}
