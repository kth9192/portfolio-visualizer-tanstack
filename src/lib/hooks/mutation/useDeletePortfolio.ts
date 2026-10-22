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
        await queryClient.cancelQueries({ queryKey: queryKeys.portfolios.all })

        const prevPortfolios = queryClient.getQueryData<PortfolioDTO[]>(
          queryKeys.portfolios.list(),
        )

        queryClient.setQueryData<PortfolioDTO[]>(queryKeys.portfolios.list(), (old) =>
          (old ?? []).filter((p) => p.id !== portfolioId),
        )

        return { prevPortfolios }
      },
      onSuccess: (deleted) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.portfolios.all })
        // 서버는 없는 포트폴리오에 null을 돌려준다
        if (!deleted) {
          showToast.error('삭제할 포트폴리오를 찾을 수 없습니다.')
          return
        }
        showToast.success('포트폴리오가 삭제되었습니다.')
      },
      onError: (error, _portfolioId, context) => {
        console.error('포트폴리오 삭제 실패:', error)
        // 미리 지운 목록을 되돌린다
        queryClient.setQueryData(queryKeys.portfolios.list(), context?.prevPortfolios)
        showToast.error(
          '포트폴리오를 삭제하지 못했습니다.',
          '잠시 후 다시 시도해 주세요.',
        )
      },
      onSettled: () => setDeletingId(null),
      retry: 1,
    }),
    deletingId,
  }
}

export default useDeletePortfolio
