import type { MarketRanking } from '#/interface/dto/market'
import TreeMapChart from '#/components/chart/treeMapChart'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import { APEX_TOOLTIP_RESET_CLASS } from '#/components/backtesting/backtestingChartModel'
import { TREEMAP_TONES, buildTreemapDescription, buildTreemapModel } from './marketChangeModel'

interface UsTreeMapProps {
  stockRankings: MarketRanking[]
  yesterdayRankings: MarketRanking[]
}

function UsTreeMap({ stockRankings, yesterdayRankings }: UsTreeMapProps) {
  const model = useMemo(
    () => buildTreemapModel(stockRankings, yesterdayRankings),
    [stockRankings, yesterdayRankings],
  )
  const options = useMemo(
    () => ({
      chart: {
        type: 'treemap' as const,
        accessibility: { description: buildTreemapDescription(model) },
      },
      plotOptions: { treemap: { distributed: true, enableShades: false } },
      // distributed여야 글자색을 타일(dataPointIndex)마다 고른다. 아니면 계열 색 하나만 쓴다
      dataLabels: { distributed: true, style: { colors: model.labelColors } },
    }),
    [model],
  )
  const shown = model.points.length

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="h-5 w-5" />
          <CardTitle className="text-2xl">
            <h2>미국 시장 대형주 변동</h2>
          </CardTitle>
        </div>
        <p className="text-sm text-muted-foreground">
          타일 크기는 시가총액, 색은 전 거래일 대비 가격 변동입니다.
          {shown > 0 && shown < model.total &&
            ` ${model.total}개 중 ${shown}개 종목을 표시합니다(전 거래일 순위에 없던 종목은 제외).`}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* 색은 전날 대비 가격 변동이라 비교할 스냅샷이 없으면 그리지 않는다 */}
        {shown > 0 ? (
          <>
            {/* Apex는 타일보다 넓은 라벨을 그릴 때 정해 세로로 눕힌다(formatter는 타일 크기를 모른다).
                눕힌 라벨만 숨긴다. 그 종목 값은 툴팁에서 보고, 표가 36rem 이상이면 순위표 등락률 열에서도 본다 */}
            <div
              className={`[&_.apexcharts-data-labels[transform*='rotate']]:hidden ${APEX_TOOLTIP_RESET_CLASS}`}
            >
              <TreeMapChart series={[{ data: model.points }]} options={options} />
            </div>
            <ul
              aria-label="색 범례"
              className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
            >
              {Object.values(TREEMAP_TONES).map((tone) => (
                <li key={tone.label} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`size-3 rounded-sm ${tone.swatchClass}`} />
                  {tone.label}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">
            비교할 이전 데이터가 없습니다
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export default UsTreeMap
