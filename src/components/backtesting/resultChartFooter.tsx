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
import { ChevronDown, Download } from 'lucide-react'
import { buildResultCsv, buildResultCsvFileName } from './resultCsvModel'

// 누적 수익률 차트 아래: 벤치마크 상태 안내, 「표로 보기」, CSV 내려받기.
// 백테스트 결과·포트폴리오 상세·ETF 상세가 같이 쓴다

// 엑셀이 한글을 깨뜨리지 않도록 UTF-8 BOM을 붙인다
function downloadCsv(series: ChartSeriesItem[]) {
  const blob = new Blob(['﻿', buildResultCsv(series)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = buildResultCsvFileName(series)
  link.click()
  URL.revokeObjectURL(url)
}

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
        <p className="text-sm text-muted-foreground">
          벤치마크를 불러오는 중입니다.
        </p>
      )}
      {/* 벤치마크를 받지 못하면 포트폴리오 선만 그려지므로 알린다 */}
      {benchmarkError && (
        <p role="alert" className="text-sm text-red-700">
          벤치마크 데이터를 불러오지 못해 포트폴리오만 표시합니다.
        </p>
      )}
      <Collapsible className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="data-[state=open]:[&>svg]:rotate-180"
            >
              표로 보기
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </Button>
          </CollapsibleTrigger>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => downloadCsv(series)}
            // 호버하면 색을 뒤집어 누를 수 있는 버튼임을 분명히 한다(상세 화면 「수정」과 같은 방식)
            className="text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <Download aria-hidden="true" />
            CSV 내려받기
          </Button>
        </div>
        <CollapsibleContent>
          <BenchmarkReturnTable
            rows={buildTableRows(series)}
            lastMonth={lastMonth}
          />
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

export default ResultChartFooter
