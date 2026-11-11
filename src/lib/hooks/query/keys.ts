// 도메인별 쿼리 키 팩토리. all은 그 도메인 전체(무효화 범위)이고, 하위 키는 모두 all로 시작한다.
// 그래서 portfolios.all을 무효화하면 목록과 단건이 함께 다시 조회된다
export const queryKeys = {
  etfInfos: {
    all: ['etf-infos'] as const,
    composition: (symbols: string[]) =>
      [...queryKeys.etfInfos.all, 'composition', ...symbols] as const,
    detail: (symbol: string) =>
      [...queryKeys.etfInfos.all, 'detail', symbol] as const,
  },
  portfolios: {
    all: ['portfolios'] as const,
    list: () => [...queryKeys.portfolios.all, 'list'] as const,
    detail: (id: string) =>
      [...queryKeys.portfolios.all, 'detail', id] as const,
    analysis: (id: string) =>
      [...queryKeys.portfolios.all, 'analysis', id] as const,
  },
  backtesting: {
    all: ['backtesting'] as const,
    monthly: (...params: readonly unknown[]) =>
      [...queryKeys.backtesting.all, 'monthly', ...params] as const,
  },
  benchmarks: {
    all: ['benchmarks'] as const,
    period: (startDate: string, endDate: string) =>
      [...queryKeys.benchmarks.all, startDate, endDate] as const,
  },
  trends: {
    all: ['trends'] as const,
  },
  market: {
    all: ['market'] as const,
    ranking: () => [...queryKeys.market.all, 'ranking'] as const,
    trend: () => [...queryKeys.market.all, 'trend'] as const,
  },
}
