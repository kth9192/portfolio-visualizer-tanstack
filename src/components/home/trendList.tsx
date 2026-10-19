import { useEffect, useMemo } from 'react'

import { differenceInDays } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import useGetTrends from '#/lib/hooks/query/useGetTrends'
import useGetEtfInfos from '#/lib/hooks/query/useGetEtfInfos'
import { DEFAULT_TICKERS } from '#/lib/resource'
import { useHorizontalScroll } from '#/lib/hooks/useHorizontalScroll'
import { Button } from '../ui/button'
import CustomSpinner from '../spinner/customSpinner'
import CustomTooltip from '../tooltip/customTooltip'

function TrendList() {
  const {
    data: etfList,
    // isLoading: etfLoading,
    // error: etfError,
  } = useGetEtfInfos({})

  const {
    data: trends,
    isLoading: trendsLoading,
    error: trendsError,
  } = useGetTrends({})

  const dataSource = useMemo(() => {
    return DEFAULT_TICKERS.map((ticker) => {
      // 최신 날짜가 앞: prices[0]이 마감된 최신 종가, prices[1]이 그 전 거래일 종가
      const prices =
        trends
          ?.filter((item) => item.symbol === ticker)
          .sort((pre, post) => differenceInDays(post.date, pre.date)) ?? []
      const latest = prices.at(0)
      const previous = prices.at(1)

      return {
        symbol: ticker,
        latest,
        change:
          latest && previous ? latest.adj_close - previous.adj_close : undefined,
      }
    })
  }, [trends])

  // 시장 마감 기준일(UTC 날짜). 오늘 장이 끝나기 전에는 지난 거래일이다.
  const baseDate = dataSource
    .find((trend) => trend.latest)
    ?.latest?.date
  const baseDateLabel = baseDate
    ? new Date(baseDate).toISOString().slice(0, 10)
    : undefined

  const getChangeColor = (changePercent: number) => {
    return changePercent > 0
      ? 'text-green-600'
      : changePercent < 0
        ? 'text-destructive'
        : 'text-muted-foreground'
  }

  const {
    scrollContainerRef,
    canScrollLeft,
    canScrollRight,
    isDragging,
    handleMouseDown,
    checkScrollability,
    scrollTo,
  } = useHorizontalScroll()

  // 데이터 변경 시 스크롤 상태 업데이트
  useEffect(() => {
    checkScrollability()
  }, [dataSource, checkScrollability])

  return (
    <div className="flex flex-col w-full gap-6 ">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-medium text-foreground tracking-tight">시장 현황</h2>
        {baseDateLabel && (
          <p className="text-sm text-muted-foreground">
            {baseDateLabel} 종가 · 전일 대비 (미국 시장 마감 기준)
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollTo('left')}
          disabled={!canScrollLeft}
          className="h-8 w-8"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => scrollTo('right')}
          disabled={!canScrollRight}
          className="h-8 w-8"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div
        ref={scrollContainerRef}
        className={`overflow-x-auto scrollbar-hide select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
        onScroll={checkScrollability}
      >
        {trendsLoading ? (
          <div className="flex flex-col items-center justify-center w-full gap-4 bg-card rounded-lg border border-border p-12">
            <CustomSpinner />
          </div>
        ) : trendsError ? (
          <p>{trendsError.message}</p>
        ) : (
          <ol
            className="flex gap-4 items-stretch"
            onMouseDown={handleMouseDown}
          >
            {dataSource.map((trend) => (
              <li
                key={trend.symbol}
                className={twMerge(
                  'flex w-[320px] flex-col gap-4 bg-card rounded-lg p-4 border border-border flex-shrink-0 flex-grow-0',
                  'hover:bg-muted transition-colors duration-200',
                )}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div className="flex flex-col">
                  <span className="font-semibold text-lg">{trend.symbol}</span>

                  <CustomTooltip
                    content={
                      <div>
                        {
                          etfList?.find((etf) => etf.symbol === trend.symbol)
                            ?.longName
                        }
                      </div>
                    }
                    triggerClass="text-muted-foreground text-sm cursor-help"
                  >
                    <span>
                      {
                        etfList?.find((etf) => etf.symbol === trend.symbol)
                          ?.longName
                      }
                    </span>
                  </CustomTooltip>
                </div>

                <div className="flex items-center">
                  <div className="flex items-center gap-1">
                    <CustomTooltip
                      content={'가장 가까운 미국 시장 마감 후 가격입니다.'}
                    >
                      <span className=" cursor-help">
                        {trend.latest ? `${trend.latest.adj_close.toFixed(2)} $` : '-'}
                      </span>
                    </CustomTooltip>
                  </div>
                  <div
                    className={twMerge(
                      'flex ml-auto gap-2 font-medium text-lg',
                      getChangeColor(trend.change ?? 0),
                    )}
                  >
                    <span>
                      {trend.change === undefined
                        ? '-'
                        : `${trend.change > 0 ? '+' : ''}${trend.change.toFixed(2)}$`}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

export default TrendList
