import usePortfolios from '#/lib/hooks/query/usePortfolios'
import { cn } from '#/lib/utils'
import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowRight, ArrowUp, Minus } from 'lucide-react'
import { Button } from '../ui/button'
import {
  formatPortfolioPeriod,
  initialAmountLabel,
  portfolioDisplayName,
  portfolioLinkLabel,
  portfolioMetricsDisplay,
} from './portfolioListModel'
import { formatWeightPercent, sortByWeightDesc } from './portfolioPresetsModel'

// 수익률 방향 색·아이콘(시장 현황 trendList와 같은 규칙)
const RETURN_DIRECTION_STYLE = {
  up: { color: 'text-green-700', Icon: ArrowUp },
  down: { color: 'text-red-700', Icon: ArrowDown },
  flat: { color: 'text-muted-foreground', Icon: Minus },
  none: { color: 'text-muted-foreground', Icon: null },
} as const

function PortfolioList() {
  const {
    data: portfolios,
    isLoading,
    error,
    refetch,
  } = usePortfolios({
    options: {},
  })

  const title = (
    <h2 className="text-xl font-medium text-foreground tracking-tight">
      내 포트폴리오
    </h2>
  )

  // 로딩 막대(h-10)를 빈 상태 문구 2줄 높이에 맞춰, 결과가 와도 카드 높이가 거의 같게 한다
  // (2026-10-20 측정: 로딩·빈 상태 모두 125px)
  return isLoading ? (
    <div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
      {title}
      <div
        role="status"
        className="h-10 w-full max-w-md rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
      >
        <span className="sr-only">내 포트폴리오를 불러오는 중입니다</span>
      </div>
    </div>
  ) : error ? (
    <div className="flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-6">
      {title}
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-card p-6 text-center"
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-foreground">
            내 포트폴리오를 불러올 수 없습니다
          </h3>
          <p className="text-sm text-muted-foreground">
            잠시 후 다시 시도해 주세요.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    </div>
  ) : portfolios && portfolios.length > 0 ? (
    <div className="flex flex-col w-full gap-6 bg-card rounded-xl border border-border p-6">
      {title}
      <ul className="divide-y divide-border">
        {portfolios.map((portfolio) => {
          const display = portfolioMetricsDisplay(portfolio.metrics)
          const direction = RETURN_DIRECTION_STYLE[display.direction]
          const DirectionIcon = direction.Icon
          const initialLabel = initialAmountLabel(
            portfolio.initialAmount,
            portfolio.monthlyContribution,
          )
          const period = formatPortfolioPeriod(
            portfolio.setting.startDate,
            portfolio.setting.endDate,
          )

          return (
            <li
              key={portfolio.id}
              className="group relative flex items-center justify-between gap-3 rounded-lg p-3 transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="text-base font-medium text-foreground break-words">
                    {/* 추천 포트폴리오와 같은 stretched link. 모서리 클릭이 빠지지 않게 오버레이는 각지게 둔다 */}
                    <Link
                      to="/portfolio/$id"
                      params={{ id: portfolio.id }}
                      aria-label={portfolioLinkLabel(portfolio.name)}
                      className="text-foreground outline-none after:absolute after:inset-0"
                    >
                      {portfolioDisplayName(portfolio.name)}
                    </Link>
                  </h3>
                  <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                    {portfolio.description || '설명 없음'}
                  </p>
                  {portfolio.assets.length > 0 ? (
                    <ul
                      aria-label="구성 종목과 비중"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {sortByWeightDesc(portfolio.assets).map((asset) => (
                        <li
                          key={asset.id}
                          className="rounded-full border border-border bg-card px-2.5 py-0.5 text-sm text-foreground"
                        >
                          <span className="font-medium">{asset.symbol}</span>{' '}
                          <span className="text-muted-foreground">
                            {formatWeightPercent(asset.weight)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      구성 종목 없음
                    </p>
                  )}
                </div>

                <dl className="flex shrink-0 flex-wrap gap-x-8 gap-y-3 lg:flex-col lg:items-end lg:gap-2">
                  <div className="flex flex-col gap-0.5 lg:items-end">
                    <dt className="text-xs text-muted-foreground">최종 평가액</dt>
                    <dd className="whitespace-nowrap text-base font-medium text-foreground">
                      {display.amountText}
                    </dd>
                    {initialLabel && (
                      <dd className="whitespace-nowrap text-xs text-muted-foreground">
                        {initialLabel}
                      </dd>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5 lg:items-end">
                    <dt className="text-xs text-muted-foreground">누적 수익률</dt>
                    <dd
                      className={cn(
                        'flex items-center gap-1 whitespace-nowrap text-base font-medium',
                        direction.color,
                      )}
                    >
                      {DirectionIcon && (
                        <DirectionIcon aria-hidden="true" className="size-4" />
                      )}
                      {display.returnText}
                      {display.missing && (
                        <span className="sr-only">계산된 값이 없습니다</span>
                      )}
                    </dd>
                    {period && (
                      <dd className="whitespace-nowrap text-xs text-muted-foreground">
                        기간 {period}
                      </dd>
                    )}
                  </div>
                </dl>
              </div>
              <ArrowRight
                aria-hidden="true"
                className="size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
              />
            </li>
          )
        })}
      </ul>
    </div>
  ) : (
    // 만들기 버튼은 제목 줄(TitleComponent)에 항상 있으므로 여기서는 반복하지 않는다
    <div className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card p-6">
      {title}
      <p className="text-sm text-muted-foreground">
        아직 만든 포트폴리오가 없어요. 아래 추천 포트폴리오로 시작하거나 직접
        만들어 보세요.
      </p>
    </div>
  )
}

export default PortfolioList
