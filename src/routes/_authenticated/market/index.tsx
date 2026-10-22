import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { getQueryClient } from '#/lib/queryProvider'
import { queryKeys } from '#/lib/hooks/query/keys'
import { getMarketDataFn } from '#/lib/server/functions/market'
import PageContainer from '#/components/container/pageContainer'
import RaiseCard from '#/components/market/raiseCard'
import LowerCard from '#/components/market/lowerCard'
import HotCard from '#/components/market/hotCard'
import CapSortedTable from '#/components/market/capSortedTable'
import MarketTrendTable from '#/components/market/marketTrendTable'
import UsTreeMap from '#/components/market/usTreeMap'

export const Route = createFileRoute('/_authenticated/market/')({
  head: () => ({ meta: [{ title: '시장 분석 | Portfolio Visualizer' }] }),
  loader: () =>
    getQueryClient().ensureQueryData({
      queryKey: queryKeys.market.all,
      queryFn: getMarketDataFn,
    }),
  component: RouteComponent,
})

function RouteComponent() {
  const { data } = useQuery({
    queryKey: queryKeys.market.all,
    queryFn: getMarketDataFn,
    staleTime: 1000 * 60 * 5,
  })

  if (!data) return null

  const { stockRankings, trendingData } = data

  return (
    <PageContainer>
      <div className="space-y-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">시장 분석</h1>
          <p className="text-muted-foreground">실시간 미국 주식 시장 데이터 및 트렌드 분석</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <RaiseCard stockRankings={stockRankings.current} />
          <LowerCard stockRankings={stockRankings.current} />
          <HotCard trendingData={trendingData} />
        </div>

        <CapSortedTable stockRankings={stockRankings.current} />

        <MarketTrendTable data={trendingData} />
      </div>

      <UsTreeMap
        stockRankings={stockRankings.current}
        yesterdayRankings={stockRankings.yesterday}
      />
    </PageContainer>
  )
}
