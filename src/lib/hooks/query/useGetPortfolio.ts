import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import { getPortfolioByIdFn } from '#/lib/server/functions/portfolio'
import { fromUtcCalendarDate } from '#/lib/calendarDate'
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
    // UTC 자정으로 저장된 날짜를 같은 달력 날짜의 로컬 자정으로 바꾼다
    queryFn: async () => {
      const portfolio = await getPortfolioByIdFn({ data: { portfolioId: id } })
      if (!portfolio) return portfolio
      return {
        ...portfolio,
        setting: {
          ...portfolio.setting,
          startDate: fromUtcCalendarDate(portfolio.setting.startDate),
          endDate: fromUtcCalendarDate(portfolio.setting.endDate),
        },
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetPortfolio
