import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import { getPortfoliosFn } from '#/lib/server/functions/portfolio'

interface useGetPortfoliosProps {
  options?: Omit<
    UseQueryOptions<PortfolioDTO[], Error, PortfolioDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn' | 'initalData'
  >
}

function useGetPortfolios({ options }: useGetPortfoliosProps) {
  return useQuery({
    queryKey: queryKeys.portfolios,
    queryFn: getPortfoliosFn,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetPortfolios
