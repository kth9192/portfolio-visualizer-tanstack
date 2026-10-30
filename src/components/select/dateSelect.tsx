import YearSelect from './yearSelect'
import MonthSelect from './monthSelect'

interface DateSelectProps {
  value: Date
  onSelect: (value: Date) => void
  triggerClass?: string
  // 「시작일」 → 트리거 이름 「시작일 연도」「시작일 월」(M-1)
  label?: string
  // 고를 수 있는 마지막 달. 그 해에서는 뒤의 달을 막고, 연도를 바꿔 넘어가면 그 달로 당긴다
  max?: Date
}

// 연도를 바꿀 때의 달. 최대 해로 넘어가면 최대 달을 넘지 않게 당긴다
export function monthForYear(
  selectedYear: number,
  month: number,
  max: Date | undefined,
): number {
  if (!max || selectedYear !== max.getFullYear()) return month
  return Math.min(month, max.getMonth() + 1)
}

function DateSelect({
  value,
  onSelect,
  triggerClass,
  label,
  max,
}: DateSelectProps) {
  const year = value.getFullYear()
  const month = value.getMonth() + 1
  const maxYear = max?.getFullYear()
  const maxMonth = max ? max.getMonth() + 1 : undefined

  const handleYearChange = (selectedYear: number) => {
    onSelect(
      new Date(selectedYear, monthForYear(selectedYear, month, max) - 1, 1),
    )
  }

  const handleMonthChange = (selectedMonth: number) => {
    onSelect(new Date(year, selectedMonth - 1, 1))
  }

  return (
    <div className="flex gap-2">
      <YearSelect
        value={year}
        triggerClass={triggerClass}
        ariaLabel={label && `${label} 연도`}
        maxYear={maxYear}
        onSelectYear={(year: number) => {
          handleYearChange(year)
        }}
      />
      <MonthSelect
        value={month}
        triggerClass={triggerClass}
        ariaLabel={label && `${label} 월`}
        maxMonth={year === maxYear ? maxMonth : undefined}
        onSelectMonth={(month: number) => {
          handleMonthChange(month)
        }}
      />
    </div>
  )
}

export default DateSelect
