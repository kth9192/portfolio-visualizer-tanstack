import { savePortfolioFn } from '#/lib/server/functions/portfolio'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../query/keys'
import type { PortfolioCreateDTO } from '#/interface/dto/portfolio'

function useSavePortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: PortfolioCreateDTO) => savePortfolioFn({ data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolios })
    },
    onError: (error) => {
      console.error('포트폴리오 생성 실패:', error)
    },
    retry: 1,
  })
}

export default useSavePortfolio
