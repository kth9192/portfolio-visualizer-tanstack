import { getEtfTrend } from '#/lib/server/functions/etf'
import type { EtfPriceDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'

interface useTrendsProps {
  options?: Omit<
    UseQueryOptions<EtfPriceDTO[], Error, EtfPriceDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn'
  >
}

function useTrends({ options }: useTrendsProps) {
  return useQuery({
    queryKey: queryKeys.trends.all,
    queryFn: getEtfTrend,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useTrends
