import {
  buildTableRows,
  formatUtcMonth,
} from '#/components/home/benchmarkChartModel'
import type { ChartSeriesItem } from '#/components/home/benchmarkChartModel'
import BenchmarkReturnTable from '#/components/home/benchmarkReturnTable'
import { Button } from '#/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible'
import { ChevronDown } from 'lucide-react'

// 누적 수익률 차트 아래: 벤치마크 상태 안내와 「표로 보기」. 백테스트 결과와 포트폴리오 상세가 같이 쓴다
function ResultChartFooter({
  series,
  benchmarkLoading,
  benchmarkError,
}: {
  series: ChartSeriesItem[]
  benchmarkLoading: boolean
  benchmarkError: boolean
}) {
  const lastMonth = series.length
    ? formatUtcMonth(Math.max(...series.map((item) => item.data.at(-1)!.x)))
    : undefined

  return (
    <>
      {benchmarkLoading && (
        <p className="text-sm text-muted-foreground">벤치마크를 불러오는 중입니다.</p>
      )}
      {/* 벤치마크를 받지 못하면 포트폴리오 선만 그려지므로 알린다 */}
      {benchmarkError && (
        <p role="alert" className="text-sm text-red-700">
          벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.
        </p>
      )}
      <Collapsible className="flex flex-col gap-3">
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="self-start data-[state=open]:[&>svg]:rotate-180"
          >
            표로 보기
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <BenchmarkReturnTable rows={buildTableRows(series)} lastMonth={lastMonth} />
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

export default ResultChartFooter
