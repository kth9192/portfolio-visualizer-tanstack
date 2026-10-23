export type BacktestingResultStatus =
  | 'idle'
  | 'loading'
  | 'error'
  | 'empty'
  | 'insufficient'
  | 'ready'

export function getBacktestingResultStatus({
  isLoading,
  isError,
  hasData,
  canSimulate,
  pointCount,
}: {
  isLoading: boolean
  isError: boolean
  hasData: boolean
  canSimulate: boolean
  pointCount: number
}): BacktestingResultStatus {
  if (isLoading) return 'loading'
  if (isError) return 'error'
  if (!canSimulate || !hasData) return 'idle'
  if (pointCount === 0) return 'empty'
  if (pointCount < 2) return 'insufficient'
  return 'ready'
}
