import type { MarketTrending } from '#/interface/dto/market'
import CustomTooltip from '#/components/tooltip/customTooltip'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { formatSignedPercent } from '#/lib/utils'
import { Flame } from 'lucide-react'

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
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-sm font-medium">
            <h3>HOT 종목</h3>
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            최근 3개월 평균 회전율이 1년 평균보다 많이 늘어난 종목 (최대 3개)
          </p>
        </div>
        <Flame aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {top3.length === 0 ? (
          <p className="text-sm text-muted-foreground">회전율이 늘어난 종목이 없습니다</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {top3.map((item) => (
              <li key={item.symbol}>
                <CustomTooltip
                  content={item.shortName}
                  focusable
                  triggerClass="cursor-default rounded-full"
                >
                  <span className="flex items-center gap-1 border border-border text-foreground bg-card rounded-full px-3 py-1">
                    <span className="text-sm">{item.symbol}</span>
                    <span className="text-xs tabular-nums text-blue-700">
                      {formatSignedPercent(item.turnoverChange)}
                    </span>
                  </span>
                </CustomTooltip>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export default HotCard
