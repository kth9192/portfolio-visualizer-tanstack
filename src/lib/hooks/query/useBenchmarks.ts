import { getBenchmark } from '#/lib/server/functions/benchmark'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryOptions } from '@tanstack/react-query'
import { queryKeys } from './keys'
import type { BenchmarkData } from '#/interface/dto/benchmark'
import { format } from 'date-fns'
import { toUtcCalendarDate } from '#/lib/calendarDate'

interface useBenchmarksProps {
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

function useBenchmarks({
  startDate,
  endDate,
  options,
}: useBenchmarksProps) {
  return useQuery({
    queryKey: queryKeys.benchmarks.period(
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd'),
    ),
    queryFn: () =>
      getBenchmark({
        data: {
          // 같은 달력 날짜의 UTC 자정으로 보낸다(서버는 UTC 기준으로 년월을 만든다)
          start_date: toUtcCalendarDate(startDate),
          end_date: toUtcCalendarDate(endDate),
        },
      }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export default useBenchmarks
