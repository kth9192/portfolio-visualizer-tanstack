import { getETFList } from '#/lib/server/functions/etf'
import type { ETFInfoDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'

interface useGetEtfInfosProps {
  options?: Omit<
    UseQueryOptions<ETFInfoDTO[], Error, ETFInfoDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn'
  >
}

function useGetEtfInfos({ options }: useGetEtfInfosProps) {
  return useQuery({
    queryKey: queryKeys.list,
    queryFn: getETFList,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetEtfInfos
