import type { MarketTrending } from '#/interface/dto/market'
import CustomTooltip from '#/components/tooltip/customTooltip'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'

interface HotCardProps {
  trendingData: MarketTrending[]
}

function HotCard({ trendingData }: HotCardProps) {
  // 1년치 데이터가 없는 종목은 같은 기준으로 비교할 수 없어 뺀다.
  // 회전율이 줄어든 종목은 '증가'로 보여 주지 않는다
  const top3 = trendingData
    .filter(
      (item): item is typeof item & { turnoverChange: number } =>
        item.turnoverChange !== null && item.turnoverChange > 0,
    )
    .sort((a, b) => b.turnoverChange - a.turnoverChange)
    .slice(0, 3)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">HOT 종목</CardTitle>
        <span className="size-4">🔥</span>
      </CardHeader>
      <CardContent className="flex flex-col justify-between h-full">
        <div className="text-2xl font-bold">
          {top3.length === 0 && '-'}
          {top3.map((item, idx) => (
            <CustomTooltip
              key={item.symbol}
              content={<div>{item.shortName}</div>}
            >
              <div>
                <span>{item.symbol}</span>
                {idx < top3.length - 1 && <span>,</span>}
              </div>
            </CustomTooltip>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-1">최근 3개월 회전율 증가 상위 종목(최대 3개)</p>
      </CardContent>
    </Card>
  )
}

export default HotCard
