import type { MarketRanking } from '#/interface/dto/market'
import CustomTooltip from '#/components/tooltip/customTooltip'

interface CardTickerProps {
  item: MarketRanking
}

function CardTicker({ item }: CardTickerProps) {
  return (
    <CustomTooltip content={item.shortName} contentClass="fill-black bg-black">
      <div className="flex justify-center items-center border border-border text-foreground bg-card hover:bg-foreground hover:text-background rounded-full px-3 py-1 transition-colors duration-200 cursor-pointer">
        <span className="text-sm">{item.symbol}</span>
      </div>
    </CustomTooltip>
  )
}

export default CardTicker
