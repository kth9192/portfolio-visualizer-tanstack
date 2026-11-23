import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import DeletePortfolioDialog from '#/components/dialog/deletePortfolioDialog'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import useDeletePortfolio from '#/lib/hooks/mutation/useDeletePortfolio'
import { DIRECTION_TEXT_CLASS, cn } from '#/lib/utils'
import { format } from 'date-fns'
import { ArrowDown, ArrowUp, Minus, Pencil, Trash2 } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import {
  formatPortfolioPeriod,
  initialAmountLabel,
  portfolioDisplayName,
  portfolioLinkLabel,
  portfolioMetricsDisplay,
} from '#/components/home/portfolioListModel'
import PortfolioAssetChips from './portfolioAssetChips'

interface PortfolioListItemProps {
  portfolio: PortfolioDTO
}

const DIRECTION_ICON = { up: ArrowUp, down: ArrowDown, flat: Minus, none: null }

// 표시는 Home 내 포트폴리오 목록과 같은 모델 함수를 쓴다(docs/design/portfolio.md L-2)
function PortfolioListItem({ portfolio }: PortfolioListItemProps) {
  const { mutate: deletePortfolio, isPending } = useDeletePortfolio()
  const name = portfolioDisplayName(portfolio.name)
  const display = portfolioMetricsDisplay(portfolio.metrics)
  const DirectionIcon = DIRECTION_ICON[display.direction]
  const initialLabel = initialAmountLabel(portfolio.initialAmount, portfolio.monthlyContribution)
  const period = formatPortfolioPeriod(portfolio.setting.startDate, portfolio.setting.endDate)

  return (
    <li className="group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring sm:p-6">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="min-w-0 break-words text-xl font-medium tracking-tight">
              {/* 카드 전체를 누를 수 있게 한다(Home 목록과 같은 stretched link) */}
              <Link
                to="/portfolio/$id"
                params={{ id: portfolio.id }}
                aria-label={portfolioLinkLabel(portfolio.name)}
                className="text-foreground outline-none after:absolute after:inset-0"
              >
                {name}
              </Link>
            </h2>
            <Badge variant="secondary">
              {rebalanceFrequencyToKorean(portfolio.setting.rebalanceFrequency)}
            </Badge>
          </div>
          {portfolio.description && (
            <p className="line-clamp-2 break-words text-sm text-muted-foreground">
              {portfolio.description}
            </p>
          )}
          <PortfolioAssetChips assets={portfolio.assets} />
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>생성 {format(portfolio.created, 'yyyy.MM.dd')}</span>
            <span>수정 {format(portfolio.updated, 'yyyy.MM.dd')}</span>
          </p>
        </div>

        <dl className="flex shrink-0 flex-wrap gap-x-8 gap-y-3 lg:flex-col lg:items-end lg:gap-2">
          <div className="flex flex-col gap-0.5 lg:items-end">
            <dt className="text-xs text-muted-foreground">최종 평가액</dt>
            <dd className="whitespace-nowrap text-base font-medium text-foreground">
              {display.amountText}
            </dd>
            {initialLabel && (
              <dd className="whitespace-nowrap text-xs text-muted-foreground">{initialLabel}</dd>
            )}
          </div>
          <div className="flex flex-col gap-0.5 lg:items-end">
            <dt className="text-xs text-muted-foreground">누적 수익률</dt>
            <dd
              className={cn(
                'flex items-center gap-1 whitespace-nowrap text-base font-medium',
                display.direction === 'none'
                  ? 'text-muted-foreground'
                  : DIRECTION_TEXT_CLASS[display.direction],
              )}
            >
              {DirectionIcon && <DirectionIcon aria-hidden="true" className="size-4" />}
              {display.returnText}
              {display.missing && <span className="sr-only">계산된 값이 없습니다</span>}
            </dd>
            {period && (
              <dd className="whitespace-nowrap text-xs text-muted-foreground">기간 {period}</dd>
            )}
          </div>
        </dl>
      </div>

      {/* 버튼 줄은 본문 아래에 두어 폭과 무관하게 넘치지 않는다. 링크 오버레이 위로 올린다 */}
      <div className="relative z-10 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button asChild variant="outline" size="sm" className="h-12 sm:h-9">
          <Link
            to="/backtesting"
            search={{ id: portfolio.id }}
            aria-label={`${name} 수정`}
          >
            <Pencil aria-hidden="true" />
            수정
          </Link>
        </Button>
        <DeletePortfolioDialog name={name} onDelete={() => deletePortfolio(portfolio.id)}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            aria-label={`${name} 삭제`}
            className="h-12 text-red-700 hover:text-red-700 sm:h-9"
          >
            <Trash2 aria-hidden="true" />
            삭제
          </Button>
        </DeletePortfolioDialog>
      </div>
    </li>
  )
}

export default PortfolioListItem
