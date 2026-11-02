import { createFileRoute } from '@tanstack/react-router'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { getQueryClient } from '#/lib/queryProvider'
import useMarketRanking, {
  marketRankingQuery,
} from '#/lib/hooks/query/useMarketRanking'
import useMarketTrend, {
  marketTrendQuery,
} from '#/lib/hooks/query/useMarketTrend'
import PageContainer from '#/components/container/pageContainer'
import RankChangeCard from '#/components/market/rankChangeCard'
import HotCard from '#/components/market/hotCard'
import CapSortedTable from '#/components/market/capSortedTable'
import MarketTrendTable from '#/components/market/marketTrendTable'
import UsTreeMap from '#/components/market/usTreeMap'
import { SectionError, SectionLoading } from '#/components/market/sectionStatus'

export const Route = createFileRoute('/_authenticated/market/')({
  head: () => ({ meta: [{ title: '시장 분석 | Portfolio Visualizer' }] }),
  // 실패해도 라우트 오류 화면 대신 영역별 오류 상태로 보여 준다
  loader: async () => {
    const queryClient = getQueryClient()
    await Promise.allSettled([
      queryClient.ensureQueryData(marketRankingQuery),
      queryClient.ensureQueryData(marketTrendQuery),
    ])
  },
  component: RouteComponent,
})

// 서버가 yyyy-MM-dd 문자열로 주므로 parseISO로 로컬 날짜를 만들어 시간대 밀림을 피한다
function formatTradingDate(date: string) {
  return format(parseISO(date), 'yyyy.MM.dd(EEE)', { locale: ko })
}

function RouteComponent() {
  const ranking = useMarketRanking()
  const trend = useMarketTrend()

  const rankingData = ranking.data
  const trendData = trend.data
  const hasComparison = (rankingData?.yesterday.length ?? 0) > 0

  return (
    <PageContainer>
      <div className="space-y-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-medium tracking-tight">시장 분석</h1>
          <p className="text-muted-foreground">
            {rankingData
              ? rankingData.asOf
                ? `${formatTradingDate(rankingData.asOf)} 미국 장 마감 기준${rankingData.comparedTo ? ` · ${formatTradingDate(rankingData.comparedTo)} 대비` : ''}`
                : '기준 거래일을 확인할 수 없습니다'
              : ranking.isPending
                ? '기준 거래일을 불러오는 중입니다'
                : '기준 거래일을 확인할 수 없습니다'}
          </p>
        </div>

        <h2 className="sr-only">시장 요약</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rankingData ? (
            <>
              <RankChangeCard
                direction="up"
                stockRankings={rankingData.current}
                hasComparison={hasComparison}
              />
              <RankChangeCard
                direction="down"
                stockRankings={rankingData.current}
                hasComparison={hasComparison}
              />
            </>
          ) : ranking.isPending ? (
            <>
              <SectionLoading
                label="순위 상승 종목을 불러오는 중입니다"
                className="min-h-36"
              />
              <SectionLoading
                label="순위 하락 종목을 불러오는 중입니다"
                className="min-h-36"
              />
            </>
          ) : (
            <SectionError
              title="순위 데이터를 불러올 수 없습니다"
              onRetry={() => ranking.refetch()}
              className="md:col-span-2"
            />
          )}

          {trendData ? (
            <HotCard trendingData={trendData} />
          ) : trend.isPending ? (
            <SectionLoading
              label="HOT 종목을 불러오는 중입니다"
              className="min-h-36"
            />
          ) : (
            <SectionError
              title="HOT 종목을 불러올 수 없습니다"
              onRetry={() => trend.refetch()}
            />
          )}
        </div>

        {/* 순위 오류는 위 카드 자리에서 한 번만 알린다 */}
        {rankingData ? (
          <CapSortedTable
            stockRankings={rankingData.current}
            yesterdayRankings={rankingData.yesterday}
            hasComparison={hasComparison}
          />
        ) : ranking.isPending ? (
          <SectionLoading
            label="시가총액 순위를 불러오는 중입니다"
            className="h-[40rem]"
          />
        ) : null}

        {trendData ? (
          <MarketTrendTable
            data={trendData}
            symbolOrder={
              rankingData &&
              [...rankingData.current]
                .sort((a, b) => a.rank - b.rank)
                .map((item) => item.symbol)
            }
          />
        ) : trend.isPending ? (
          <SectionLoading
            label="거래 동향을 불러오는 중입니다"
            className="h-[32rem]"
          />
        ) : (
          <SectionError
            title="거래 동향 데이터를 불러올 수 없습니다"
            onRetry={() => trend.refetch()}
          />
        )}

        {/* 순위 오류는 위 카드 자리에서 한 번만 알린다 */}
        {rankingData ? (
          <UsTreeMap
            stockRankings={rankingData.current}
            yesterdayRankings={rankingData.yesterday}
          />
        ) : ranking.isPending ? (
          <SectionLoading
            label="대형주 변동을 불러오는 중입니다"
            className="h-[37.5rem]"
          />
        ) : null}
      </div>
    </PageContainer>
  )
}
