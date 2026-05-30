import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../query/keys'
import { deletePortfolioFn } from '#/lib/server/functions/portfolio'
import { showToast } from '#/components/toast/customToast'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { useState } from 'react'

function useDeletePortfolio() {
  const queryClient = useQueryClient()
  const [deletingId, setDeletingId] = useState<string | null>(null)

  return {
    ...useMutation({
      mutationFn: (portfolioId: string) =>
        deletePortfolioFn({ data: { portfolioId } }),
      onMutate: async (portfolioId) => {
        setDeletingId(portfolioId)
        await queryClient.cancelQueries({ queryKey: queryKeys.portfolios })

        const prevPortfolios = queryClient.getQueryData<PortfolioDTO[]>(
          queryKeys.portfolios,
        )

        queryClient.setQueryData<PortfolioDTO[]>(queryKeys.portfolios, (old) =>
          (old ?? []).filter((p) => p.id !== portfolioId),
        )

        return { prevPortfolios }
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.portfolios })
        showToast.success('포트폴리오가 삭제되었습니다.')
      },
      onError: (error) => {
        console.error('포트폴리오 삭제 실패:', error)
        showToast.error('포트폴리오 삭제 실패')
      },
      retry: 1,
    }),
    deletingId,
  }
}

export default useDeletePortfolio
