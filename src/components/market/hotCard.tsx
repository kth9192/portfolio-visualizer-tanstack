import type { MarketTrending } from '#/interface/dto/market'
import CustomTooltip from '#/components/tooltip/customTooltip'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'

interface HotCardProps {
  trendingData: MarketTrending[]
}

function HotCard({ trendingData }: HotCardProps) {
  const top3 = [...trendingData]
    .sort((a, b) => b.tradingValueGrowth2Y - a.tradingValueGrowth2Y)
    .slice(0, 3)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">HOT 종목</CardTitle>
        <span className="size-4">🔥</span>
      </CardHeader>
      <CardContent className="flex flex-col justify-between h-full">
        <div className="text-2xl font-bold">
          {top3.map((item, idx) => (
            <CustomTooltip
              key={item.symbol}
              content={<div>{item.shortName}</div>}
              contentClass="bg-black fill-black"
            >
              <div>
                <span>{item.symbol}</span>
                {idx !== 2 && <span>,</span>}
              </div>
            </CustomTooltip>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-1">거래대금 증가율 상위 3위</p>
      </CardContent>
    </Card>
  )
}

export default HotCard
