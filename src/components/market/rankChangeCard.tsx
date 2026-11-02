import type { MarketRanking } from '#/interface/dto/market'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { ChevronsDown, ChevronsUp } from 'lucide-react'
import { useMemo } from 'react'
import CardTicker from './cardTicker'

interface RankChangeCardProps {
  direction: 'up' | 'down'
  stockRankings: MarketRanking[]
  // 이전 스냅샷이 없으면 순위 변동을 계산할 수 없다
  hasComparison: boolean
}

const COPY = {
  up: {
    title: '순위 상승 종목',
    description: '시가총액 순위가 전 거래일보다 오른 종목',
    empty: '순위가 오른 종목이 없습니다',
  },
  down: {
    title: '순위 하락 종목',
    description: '시가총액 순위가 전 거래일보다 내린 종목',
    empty: '순위가 내린 종목이 없습니다',
  },
}

// 가격 등락이 아니라 시가총액 순위(change = 전일 순위 - 오늘 순위)의 오르내림을 보여 준다.
// 가격 화살표(ArrowUp/Down)와 헷갈리지 않게 Chevrons 아이콘을 쓴다
function RankChangeCard({ direction, stockRankings, hasComparison }: RankChangeCardProps) {
  const copy = COPY[direction]
  const stocks = useMemo(
    () =>
      stockRankings
        .filter((item) => (direction === 'up' ? item.change > 0 : item.change < 0))
        .sort((a, b) => a.rank - b.rank),
    [stockRankings, direction],
  )
  const Icon = direction === 'up' ? ChevronsUp : ChevronsDown

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-sm font-medium">
            <h3>{copy.title}</h3>
          </CardTitle>
          <p className="text-xs text-muted-foreground">{copy.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {hasComparison && stocks.length > 0 && (
            <span className="text-xs text-muted-foreground">{stocks.length}개</span>
          )}
          <Icon
            aria-hidden="true"
            className={direction === 'up' ? 'size-4 text-green-700' : 'size-4 text-red-700'}
          />
        </div>
      </CardHeader>
      <CardContent>
        {!hasComparison ? (
          <p className="text-sm text-muted-foreground">비교할 이전 데이터가 없습니다</p>
        ) : stocks.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {stocks.map((item) => (
              <CardTicker key={item.symbol} item={item} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{copy.empty}</p>
        )}
      </CardContent>
    </Card>
  )
}

export default RankChangeCard
