import { getEtfComposition } from '#/lib/server/functions/etf'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from './keys'

// 포트폴리오 종목의 섹터·보유 종목(현재 구성). 자주 바뀌지 않는다
function useEtfComposition(symbols: string[]) {
  const sorted = [...symbols].sort()
  return useQuery({
    queryKey: queryKeys.etfInfos.composition(sorted),
    queryFn: () => getEtfComposition({ data: { symbols: sorted } }),
    enabled: sorted.length > 0,
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  })
}

export default useEtfComposition
