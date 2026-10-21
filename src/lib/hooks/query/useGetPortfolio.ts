import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import { getPortfolioByIdFn } from '#/lib/server/functions/portfolio'
import { withLocalSettingDates } from '#/lib/calendarDate'
import type { PortfolioDTO } from '#/interface/dto/portfolio'

// UTC 자정으로 저장된 날짜를 같은 달력 날짜의 로컬 자정으로 바꾼다.
// /portfolio/$id loader도 같은 queryKey를 채우므로 이 함수를 함께 쓴다
export const fetchPortfolio = async (id: string) => {
  const portfolio = await getPortfolioByIdFn({ data: { portfolioId: id } })
  return portfolio && withLocalSettingDates(portfolio)
}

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
    queryFn: () => fetchPortfolio(id),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetPortfolio
