import { toUtcCalendarDate } from '#/lib/calendarDate'
import { savePortfolioFn } from '#/lib/server/functions/portfolio'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../query/keys'
import type { PortfolioCreateDTO } from '#/interface/dto/portfolio'

function useSavePortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    // 날짜만 저장되므로 로컬 달력 날짜를 UTC 자정으로 바꿔 보낸다
    mutationFn: (data: PortfolioCreateDTO) =>
      savePortfolioFn({
        data: {
          ...data,
          setting: {
            ...data.setting,
            startDate: toUtcCalendarDate(data.setting.startDate),
            endDate: toUtcCalendarDate(data.setting.endDate),
          },
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolios.all })
    },
    onError: (error) => {
      console.error('포트폴리오 생성 실패:', error)
    },
    retry: 1,
  })
}

export default useSavePortfolio
