import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import type { TableRowData } from './benchmarkChartModel'

interface BenchmarkReturnTableProps {
  rows: TableRowData[]
  lastMonth?: string
}

// 벤치마크 비교 차트의 「표로 보기」. 범례 숨김과 무관하게 모든 계열을 보여 준다
function BenchmarkReturnTable({ rows, lastMonth }: BenchmarkReturnTableProps) {
  return (
    <Table>
      <TableCaption>
        {lastMonth ? `${lastMonth} 기준 ` : ''}누적 수익률입니다. 각 선은
        자신의 첫 달을 0%로 둡니다.
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>계열</TableHead>
          <TableHead className="text-right">시작 달</TableHead>
          <TableHead className="text-right">최종 누적 수익률</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableHead scope="row" className="whitespace-normal font-normal">
              <span className="flex items-center gap-2">
                <svg
                  width="16"
                  height="8"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <line
                    x1="0"
                    y1="4"
                    x2="16"
                    y2="4"
                    stroke={row.color}
                    strokeWidth="2"
                    strokeDasharray={row.dashArray || undefined}
                  />
                </svg>
                <span>
                  {row.kind === 'benchmark'
                    ? row.label.replace(' (벤치마크)', '')
                    : row.label}
                  {row.kind === 'benchmark' && (
                    <span className="text-muted-foreground"> (벤치마크)</span>
                  )}
                </span>
              </span>
            </TableHead>
            <TableCell className="text-right tabular-nums">
              {row.startMonth}
            </TableCell>
            <TableCell
              className={
                row.hasData
                  ? 'text-right tabular-nums text-foreground'
                  : 'text-right text-muted-foreground'
              }
            >
              {row.valueText}
              {row.lastMonthNote && (
                <span className="text-xs text-muted-foreground">
                  {' '}
                  {row.lastMonthNote}
                </span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default BenchmarkReturnTable
