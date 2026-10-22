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
          start_date: req.startDate!,
          end_date: req.endDate!,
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
