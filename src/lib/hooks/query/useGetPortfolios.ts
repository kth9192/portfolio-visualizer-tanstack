import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import { getPortfoliosFn } from '#/lib/server/functions/portfolio'
import { withLocalSettingDates } from '#/lib/calendarDate'

// UTC 자정으로 저장된 기간을 같은 달력 날짜의 로컬 자정으로 바꾼다.
// /portfolio loader도 같은 queryKey를 채우므로 이 함수를 함께 쓴다
export const fetchPortfolios = async () =>
  (await getPortfoliosFn()).map(withLocalSettingDates)

interface useGetPortfoliosProps {
  options?: Omit<
    UseQueryOptions<PortfolioDTO[], Error, PortfolioDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn' | 'initalData'
  >
}

function useGetPortfolios({ options }: useGetPortfoliosProps) {
  return useQuery({
    queryKey: queryKeys.portfolios,
    queryFn: fetchPortfolios,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetPortfolios
