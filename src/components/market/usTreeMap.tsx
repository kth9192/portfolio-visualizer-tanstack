import type { MarketRanking } from '#/interface/dto/market'
import TreeMapChart from '#/components/chart/treeMapChart'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Sparkles } from 'lucide-react'
import { useMemo } from 'react'

interface UsTreeMapProps {
  stockRankings: MarketRanking[]
  yesterdayRankings: MarketRanking[]
}

function UsTreeMap({ stockRankings, yesterdayRankings }: UsTreeMapProps) {
  const chartData = useMemo(() => {
    if (stockRankings.length === 0 || yesterdayRankings.length === 0) return null

    const yesterdayMap = new Map(yesterdayRankings.map((item) => [item.symbol, item]))

    const data = stockRankings
      .map((item) => {
        const prevItem = yesterdayMap.get(item.symbol)
        if (!prevItem) return null

        const changePercent =
          ((item.regularMarketPrice - prevItem.regularMarketPrice) /
            prevItem.regularMarketPrice) *
          100

        const getColorByChange = (pct: number) => {
          if (pct > 5) return '#00B248'
          if (pct > 2) return '#66BB6A'
          if (pct > 0) return '#A5D6A7'
          if (pct === 0) return '#9E9E9E'
          if (pct < -5) return '#db2a2a'
          if (pct < -2) return '#de5454'
          return '#EF9A9A'
        }

        return {
          x: item.symbol,
          y: Number(item.marketCap) / 100000000,
          fillColor: getColorByChange(changePercent),
          meta: {
            shortName: item.shortName,
            change: changePercent,
            currentPrice: item.regularMarketPrice,
          },
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => Math.abs(b.meta.change) - Math.abs(a.meta.change))

    return [{ data }]
  }, [stockRankings, yesterdayRankings])

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          <CardTitle className="text-2xl">미국 시장 대형주 변동</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {/* 색은 전날 대비 가격 변동이라 비교할 스냅샷이 없으면 그리지 않는다 */}
        {chartData && chartData[0].data.length > 0 ? (
          <TreeMapChart
            series={chartData}
            options={{
              chart: { type: 'treemap' },
              plotOptions: { treemap: { distributed: true, enableShades: false } },
            }}
          />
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
