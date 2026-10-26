import { getMarketRankingFn } from '#/lib/server/functions/market'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from './keys'

// 라우트 loader의 미리 조회와 같은 키·함수를 쓴다
export const marketRankingQuery = {
  queryKey: queryKeys.market.ranking(),
  queryFn: getMarketRankingFn,
}

function useMarketRanking() {
  return useQuery({
    ...marketRankingQuery,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  })
}

export default useMarketRanking
