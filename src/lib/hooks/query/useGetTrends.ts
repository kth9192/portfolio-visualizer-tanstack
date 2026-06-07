import { getETFTrend } from '#/lib/server/functions/etf'
import type { ETFPriceDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'

interface useGetTrendsProps {
  options?: Omit<
    UseQueryOptions<ETFPriceDTO[], Error, ETFPriceDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn'
  >
}

function useGetTrends({ options }: useGetTrendsProps) {
  return useQuery({
    queryKey: queryKeys.trends,
    queryFn: getETFTrend,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetTrends
