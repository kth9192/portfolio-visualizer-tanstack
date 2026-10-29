import YearSelect from './yearSelect'
import MonthSelect from './monthSelect'

interface DateSelectProps {
  value: Date
  onSelect: (value: Date) => void
  triggerClass?: string
  // 「시작일」 → 트리거 이름 「시작일 연도」「시작일 월」(M-1)
  label?: string
}

function DateSelect({ value, onSelect, triggerClass, label }: DateSelectProps) {
  const year = value.getFullYear()
  const month = value.getMonth() + 1

  const handleYearChange = (selectedYear: number) => {
    onSelect(new Date(selectedYear, month - 1, 1))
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
        onSelectYear={(year: number) => {
          handleYearChange(year)
        }}
      />
      <MonthSelect
        value={month}
        triggerClass={triggerClass}
        ariaLabel={label && `${label} 월`}
        onSelectMonth={(month: number) => {
          handleMonthChange(month)
        }}
      />
    </div>
  )
}

export default DateSelect
