import { getEtfDetail } from '#/lib/server/functions/etf'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from './keys'

// ETF 상세의 기본 정보. 자주 바뀌지 않는다
function useEtfDetail(symbol: string) {
  return useQuery({
    queryKey: queryKeys.etfInfos.detail(symbol),
    queryFn: () => getEtfDetail({ data: { symbol } }),
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  })
}

export default useEtfDetail
