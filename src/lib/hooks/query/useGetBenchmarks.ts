import { getBenchmark } from '#/lib/server/functions/benchmark'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import { format } from 'date-fns'

interface useGetBenchmarksProps {
  startDate: Date
  endDate: Date
  options?: Omit<
    UseQueryOptions<
      BenchmarkData[],
      Error,
      BenchmarkData[],
      readonly unknown[]
    >,
    'queryKey' | 'queryFn'
  >
}

function useGetBenchmarkInfos({
  startDate,
  endDate,
  options,
}: useGetBenchmarksProps) {
  return useQuery({
    queryKey: [
      queryKeys.benchmarks,
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd'),
    ],
    queryFn: () =>
      getBenchmark({ data: { start_date: startDate, end_date: endDate } }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useGetBenchmarkInfos
