import { toUtcCalendarDate } from '#/lib/calendarDate'
import { getBacktesting } from '#/lib/server/functions/backtesting'
import type {
  BacktestingReq,
  BacktestingRes,
} from '#/interface/dto/backtesting'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'

interface useBacktestingProps {
  req: BacktestingReq
  options?: Omit<
    UseQueryOptions<BacktestingRes, Error, BacktestingRes, readonly unknown[]>,
    'queryKey' | 'queryFn'
  >
}

function useBacktesting({ req, options }: useBacktestingProps) {
  return useQuery({
    queryKey: queryKeys.backtesting.daily(
      req.ticker,
      req.startDate,
      req.endDate,
      req.rebalanceFrequency,
    ),
    queryFn: () =>
      getBacktesting({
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

export default useBacktesting
