import type { MarketRanking } from '#/interface/dto/market'
import CustomTooltip from '#/components/tooltip/customTooltip'
import { cn } from '#/lib/utils'

interface CardTickerProps {
  item: MarketRanking
}

// 칩에는 순위 변동 폭을 함께 쓴다(AAPL +1). 가격 등락이 아니다
function CardTicker({ item }: CardTickerProps) {
  const isUp = item.change > 0
  const steps = Math.abs(item.change)

  return (
    <li>
      <CustomTooltip content={item.shortName} focusable triggerClass="cursor-default rounded-full">
        <span className="flex items-center gap-1 border border-border text-foreground bg-card rounded-full px-3 py-1">
          <span className="text-sm">{item.symbol}</span>
          <span
            aria-hidden="true"
            className={cn('text-xs tabular-nums', isUp ? 'text-green-700' : 'text-red-700')}
          >
            {isUp ? '+' : '-'}
            {steps}
          </span>
          <span className="sr-only">
            순위 {steps}계단 {isUp ? '상승' : '하락'}
          </span>
        </span>
      </CustomTooltip>
    </li>
  )
}

export default CardTicker
