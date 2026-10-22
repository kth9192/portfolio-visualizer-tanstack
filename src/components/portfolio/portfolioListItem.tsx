import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import DeletePortfolioDialog from '#/components/dialog/deletePortfolioDialog'
import { Button } from '#/components/ui/button'
import useDeletePortfolio from '#/lib/hooks/mutation/useDeletePortfolio'
import { formatWithCommas } from '#/lib/utils'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale/ko'
import { Calendar, DollarSign, SquarePen, Trash, Zap } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  formatWeightPercent,
  sortByWeightDesc,
} from '#/components/home/portfolioPresetsModel'

interface PortfolioListItemProps {
  portfolio: PortfolioDTO
}

function PortfolioListItem({ portfolio }: PortfolioListItemProps) {
  const navigate = useNavigate()
  const { mutate: deletePortfolio, isPending, deletingId } = useDeletePortfolio()

  return (
    <div className="flex flex-col bg-card rounded-xl border border-border hover:border-ring/50 transition-colors duration-200 p-6">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            {/* 키보드로도 열 수 있도록 클릭 핸들러 대신 링크를 쓴다 */}
            <h3 className="text-xl font-medium tracking-tight">
              <Link
                to="/portfolio/$id"
                params={{ id: portfolio.id }}
                className="rounded-sm text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {portfolio.name}
              </Link>
            </h3>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border">
              {rebalanceFrequencyToKorean(portfolio.setting.rebalanceFrequency)}
            </span>
          </div>

          {portfolio.description && (
            <p className="text-muted-foreground mb-4 max-w-2xl text-sm">{portfolio.description}</p>
          )}

          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <DollarSign className="size-4" />
              <span>{formatWithCommas(portfolio.initialAmount)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="size-4" />
              <span>생성일: {format(portfolio.created, 'yyyy.MM.dd', { locale: ko })}</span>
            </div>
            <div className="flex items-center gap-1">
              <SquarePen className="size-4" />
              <span>수정일: {format(portfolio.updated, 'yyyy.MM.dd', { locale: ko })}</span>
            </div>
          </div>

          <ul className="flex gap-2 text-sm mt-2">
            {sortByWeightDesc(portfolio.assets).map((asset) => (
              <li key={asset.id} className="text-muted-foreground">
                {asset.symbol} ({formatWeightPercent(asset.weight)})
              </li>
            ))}
          </ul>
        </div>

        <div className="flex gap-2 ml-4">
          <Button
            size="sm"
            disabled={isPending}
            onClick={() => navigate({ to: '/backtesting', search: { id: portfolio.id } })}
            className="flex items-center gap-1"
          >
            <Zap />
            수정
          </Button>

          <DeletePortfolioDialog
            portfolioId={portfolio.id}
            onDelete={() => deletePortfolio(portfolio.id)}
          >
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isPending}
              className="flex items-center gap-1"
            >
              <Trash />
              {portfolio.id === deletingId && isPending ? '삭제중...' : '삭제'}
            </Button>
          </DeletePortfolioDialog>
        </div>
      </div>
    </div>
  )
}

export default PortfolioListItem
