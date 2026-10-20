import { useEffect, useMemo } from 'react'

import { differenceInCalendarDays, differenceInDays } from 'date-fns'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Minus,
} from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import useGetTrends from '#/lib/hooks/query/useGetTrends'
import useGetEtfInfos from '#/lib/hooks/query/useGetEtfInfos'
import { DEFAULT_TICKERS } from '#/lib/resource'
import { useHorizontalScroll } from '#/lib/hooks/useHorizontalScroll'
import { formatSignedPercent, formatSignedUsd, formatUsd } from '#/lib/utils'
import { Button } from '../ui/button'
import CustomSpinner from '../spinner/customSpinner'

// 두 날짜가 달력으로 4일 이내면 연속 거래일로 본다.
// 주말(금→월 3일), 월요일 공휴일 연휴(금→화 4일), 성금요일(목→월 4일)을 통과시키고
// 그보다 긴 간격은 데이터 누락으로 보고 비교 날짜를 표시한다.
// 평일 하루 누락(화→목 2일)은 이 기준으로 잡지 못한다(후보 D로 보완 가능).
// 근거: docs/design-review/h-2/04-designer.md 3.5 후보 A
const MAX_CONSECUTIVE_GAP_DAYS = 4

// UTC 날짜 문자열(YYYY-MM-DD)
const toDateKey = (date: Date | string) =>
  new Date(date).toISOString().slice(0, 10)

// 방향은 화면에 표시된 % 문자열로 정한다. 반올림해서 0.00%면 보합이다.
type Direction = 'up' | 'down' | 'flat' | 'none'

const getDirection = (percentText: string): Direction =>
  percentText === '-'
    ? 'none'
    : percentText.startsWith('+')
      ? 'up'
      : percentText.startsWith('-')
        ? 'down'
        : 'flat'

const DIRECTION_STYLE = {
  up: { color: 'text-green-700', Icon: ArrowUp, label: '상승' },
  down: { color: 'text-red-700', Icon: ArrowDown, label: '하락' },
  flat: { color: 'text-muted-foreground', Icon: Minus, label: '변동 없음' },
  none: { color: 'text-muted-foreground', Icon: null, label: '비교할 수 없음' },
} as const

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

  const { dataSource, baseDateKey } = useMemo(() => {
    const rows = DEFAULT_TICKERS.map((ticker) => {
      // 최신 날짜가 앞: prices[0]이 마감된 최신 수정 종가, prices[1]이 그 전 거래일 수정 종가
      const prices =
        trends
          ?.filter((item) => item.symbol === ticker)
          .sort((pre, post) => differenceInDays(post.date, pre.date)) ?? []
      const latest = prices.at(0)
      const previous = prices.at(1)
      const change =
        latest && previous ? latest.adj_close - previous.adj_close : undefined
      // 전일 값이 0이면 비율을 계산할 수 없다
      const changePercent =
        change !== undefined && previous && previous.adj_close !== 0
          ? (change / previous.adj_close) * 100
          : undefined

      return {
        symbol: ticker,
        latest,
        previous,
        change,
        changePercent,
        latestKey: latest ? toDateKey(latest.date) : undefined,
        previousKey: previous ? toDateKey(previous.date) : undefined,
        isConsecutive:
          latest && previous
            ? differenceInCalendarDays(
                new Date(latest.date),
                new Date(previous.date),
              ) <= MAX_CONSECUTIVE_GAP_DAYS
            : true,
      }
    })

    // 기준일: 모든 종목의 최신 날짜 중 가장 늦은 날짜. 오늘 장이 끝나기 전에는 지난 거래일이다.
    const latestKeys = rows.flatMap((row) => row.latestKey ?? [])
    const maxKey = latestKeys.length > 0 ? latestKeys.sort().at(-1) : undefined

    return { dataSource: rows, baseDateKey: maxKey }
  }, [trends])

  // 기준일과 연도가 같으면 MM-DD, 다르면 YYYY-MM-DD
  const formatShortDate = (dateKey: string) =>
    baseDateKey && dateKey.slice(0, 4) === baseDateKey.slice(0, 4)
      ? dateKey.slice(5)
      : dateKey

  const hasDifferentBaseDate = dataSource.some(
    (trend) => trend.latestKey && trend.latestKey !== baseDateKey,
  )
  const hasNonConsecutive = dataSource.some((trend) => !trend.isConsecutive)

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
        {baseDateKey && (
          <>
            <p className="text-sm text-muted-foreground">
              {baseDateKey} 수정 종가 · 전일 대비
            </p>
            <p className="text-sm text-muted-foreground">
              배당·분할을 반영해 조정한 가격 · 미국 시장 마감 기준
            </p>
          </>
        )}
        {hasDifferentBaseDate && (
          <p className="text-sm text-muted-foreground">
            일부 종목은 기준일이 달라 카드에 날짜를 표시했습니다.
          </p>
        )}
        {hasNonConsecutive && (
          <p className="text-sm text-muted-foreground">
            일부 종목은 직전 거래일 데이터가 없어 비교한 날짜를 표시했습니다.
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
            {dataSource.map((trend) => {
              const percentText = formatSignedPercent(trend.changePercent)
              const direction = DIRECTION_STYLE[getDirection(percentText)]
              const DirectionIcon = direction.Icon
              const isDifferentBaseDate =
                trend.latestKey !== undefined && trend.latestKey !== baseDateKey

              return (
                <li
                  key={trend.symbol}
                  className={twMerge(
                    'flex w-[320px] flex-col gap-4 bg-card rounded-lg p-4 border border-border flex-shrink-0 flex-grow-0',
                    'hover:bg-muted transition-colors duration-200',
                  )}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold text-lg">
                      {trend.symbol}
                    </span>
                    <p className="text-sm text-muted-foreground break-words min-h-5">
                      {
                        etfList?.find((etf) => etf.symbol === trend.symbol)
                          ?.longName
                      }
                    </p>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 break-words">
                        <span className="sr-only">수정 종가 </span>
                        <span className="text-lg font-semibold tabular-nums">
                          {formatUsd(trend.latest?.adj_close)}
                        </span>
                      </div>
                      <div
                        className={twMerge(
                          'flex shrink-0 flex-col items-end text-right tabular-nums',
                          direction.color,
                        )}
                      >
                        <span className="flex items-center gap-1 text-lg font-medium">
                          {DirectionIcon && (
                            <DirectionIcon
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="sr-only">
                            {trend.isConsecutive
                              ? `전일 대비 ${direction.label}`
                              : direction.label}
                          </span>
                          <span>{percentText}</span>
                        </span>
                        <span className="text-sm">
                          {formatSignedUsd(trend.change)}
                        </span>
                      </div>
                    </div>

                    {(isDifferentBaseDate || !trend.isConsecutive) && (
                      <p className="text-xs text-muted-foreground">
                        {isDifferentBaseDate && trend.latestKey && (
                          <>
                            <time dateTime={trend.latestKey}>
                              {formatShortDate(trend.latestKey)}
                            </time>{' '}
                            기준
                          </>
                        )}
                        {isDifferentBaseDate && !trend.isConsecutive && ' · '}
                        {!trend.isConsecutive && trend.previousKey && (
                          <>
                            <time dateTime={trend.previousKey}>
                              {formatShortDate(trend.previousKey)}
                            </time>{' '}
                            대비
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </div>
  )
}

export default TrendList
