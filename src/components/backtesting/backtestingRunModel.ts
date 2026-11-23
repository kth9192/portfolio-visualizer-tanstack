import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { format, startOfMonth, subMonths, subYears } from 'date-fns'

// 결과는 실행 버튼을 누른 순간의 입력으로 고정한다(docs/design/backtesting.md 4절 결정 13-b).
// 이름·설명은 결과에 영향이 없으므로 넣지 않는다
export interface BacktestingRunInput {
  assets: Array<{ symbol: string; weight: number; shares: number }>
  initialAmount: number
  monthlyContribution: number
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
    monthlyContribution: values.monthlyContribution,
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
    a.monthlyContribution === b.monthlyContribution &&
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

// 고를 수 있는 마지막 달(지난달 1일). 이번 달은 마감 전이라 계산에 넣으면 덜 지난 달을 한 달로 세어
// CAGR·변동성·샤프가 날짜에 따라 달라진다. 기간 프리셋의 종료와 직접 고르는 범위가 같은 기준을 쓴다
// (docs/design/backtesting.md 결정 2, L-1)
export function getLastSelectableMonth(today: Date = new Date()): Date {
  return startOfMonth(subMonths(today, 1))
}

export function getPeriodPresetRange(
  preset: PeriodPreset,
  today: Date = new Date(),
): { startDate: Date; endDate: Date } {
  const endDate = getLastSelectableMonth(today)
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

// 계산은 고른 종목 모두에 가격이 있는 첫 달부터 시작한다(getCommonMonths). 시작일이 그보다 이르면
// 가장 늦게 시작하는 종목과 그 달을 알린다(docs/design/backtesting.md L-1). firstMonth가 없는 종목은 건너뛴다
export function describeDataStart(
  symbols: string[],
  firstMonthBySymbol: ReadonlyMap<string, string | undefined>,
  startDate: Date,
): string | null {
  let latest: { symbol: string; month: string } | null = null
  for (const symbol of symbols) {
    const month = firstMonthBySymbol.get(symbol)
    if (month && (!latest || month > latest.month)) latest = { symbol, month }
  }
  if (!latest || format(startDate, 'yyyy-MM') >= latest.month) return null
  return `${latest.symbol} 데이터가 ${latest.month}부터 있어 계산은 그 달부터 시작합니다`
}
