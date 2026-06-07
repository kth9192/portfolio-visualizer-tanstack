import { getBacktestingMonthly } from '#/lib/server/functions/backtesting'
import type { ETFPriceMonthlyDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import type { BacktestingReq } from '#/interface/dto/backtesting'

interface useGetBacktestingMonthlyDataProps {
  req: BacktestingReq
  options?: Omit<
    UseQueryOptions<
      ETFPriceMonthlyDTO[],
      Error,
      ETFPriceMonthlyDTO[],
      readonly unknown[]
    >,
    'queryKey' | 'queryFn'
  >
}

function useGetBacktestingMonthlyData({
  req,
  options,
}: useGetBacktestingMonthlyDataProps) {
  return useQuery({
    queryKey: [
      queryKeys.backtestingMonthly,
      req.ticker,
      req.startDate,
      req.endDate,
      req.rebalanceFrequency,
    ],
    queryFn: () =>
      getBacktestingMonthly({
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

export default useGetBacktestingMonthlyData
