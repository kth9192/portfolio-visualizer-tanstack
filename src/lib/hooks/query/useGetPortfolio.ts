import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import { getPortfolioByIdFn } from '#/lib/server/functions/portfolio'
import type { PortfolioDTO } from '#/interface/dto/portfolio'

interface useGetPortfolioProps {
  id: string
  options?: Omit<
    UseQueryOptions<
      PortfolioDTO | null,
      Error,
      PortfolioDTO | null,
      readonly unknown[]
    >,
    'queryKey' | 'queryFn'
  >
}

function useGetPortfolio({ id, options }: useGetPortfolioProps) {
  return useQuery({
    queryKey: [queryKeys.portfolio, id] as const,
    queryFn: () => getPortfolioByIdFn({ data: { portfolioId: id } }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetPortfolio
