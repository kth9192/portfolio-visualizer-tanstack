import { getEtfList } from '#/lib/server/functions/etf'
import type { EtfInfoDTO } from '#/interface/dto/etf'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'

interface useEtfInfosProps {
  options?: Omit<
    UseQueryOptions<EtfInfoDTO[], Error, EtfInfoDTO[], readonly unknown[]>,
    'queryKey' | 'queryFn'
  >
}

function useEtfInfos({ options }: useEtfInfosProps) {
  return useQuery({
    queryKey: queryKeys.etfInfos.all,
    queryFn: getEtfList,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useEtfInfos
