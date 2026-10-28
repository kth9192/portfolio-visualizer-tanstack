import YearSelect from './yearSelect'
import MonthSelect from './monthSelect'

interface DateSelectProps {
  value: Date
  onSelect: (value: Date) => void
  triggerClass?: string
}

function DateSelect({ value, onSelect, triggerClass }: DateSelectProps) {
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
        onSelectYear={(year: number) => {
          handleYearChange(year)
        }}
      />
      <MonthSelect
        value={month}
        triggerClass={triggerClass}
        onSelectMonth={(month: number) => {
          handleMonthChange(month)
        }}
      />
    </div>
  )
}

export default DateSelect
