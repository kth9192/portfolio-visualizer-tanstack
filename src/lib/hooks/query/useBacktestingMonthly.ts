import { toUtcCalendarDate } from '#/lib/calendarDate'
import { getBacktestingMonthly } from '#/lib/server/functions/backtesting'
import type { EtfPriceMonthlyDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import type { BacktestingReq } from '#/interface/dto/backtesting'

interface useBacktestingMonthlyProps {
  req: BacktestingReq
  options?: Omit<
    UseQueryOptions<
      EtfPriceMonthlyDTO[],
      Error,
      EtfPriceMonthlyDTO[],
      readonly unknown[]
    >,
    'queryKey' | 'queryFn'
  >
}

function useBacktestingMonthly({
  req,
  options,
}: useBacktestingMonthlyProps) {
  return useQuery({
    queryKey: queryKeys.backtesting.monthly(
      req.ticker,
      req.startDate,
      req.endDate,
      req.rebalanceFrequency,
    ),
    queryFn: () =>
      getBacktestingMonthly({
        data: {
          ticker: req.ticker.join(','),
          // 로컬 자정을 그대로 보내면 KST에서 전날(전월 말)이 된다. 같은 달력 날짜의 UTC 자정으로 보낸다
          start_date: toUtcCalendarDate(req.startDate!),
          end_date: toUtcCalendarDate(req.endDate!),
        },
      }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useBacktestingMonthly
