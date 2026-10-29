// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import type * as RouterModule from '@tanstack/react-router'
import type {
  MarketRanking,
  MarketRankingResponse,
  MarketTrending,
} from '#/interface/dto/market'
import { Route } from './index'

interface QueryState<T> {
  data: T | undefined
  isPending: boolean
  refetch: ReturnType<typeof vi.fn>
}

const queries = vi.hoisted(() => ({
  ranking: {} as QueryState<MarketRankingResponse>,
  trend: {} as QueryState<MarketTrending[]>,
}))

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof RouterModule>()),
  createFileRoute: () => (options: unknown) => ({ options }),
}))
vi.mock('#/lib/hooks/query/useMarketRanking', () => ({
  default: () => queries.ranking,
  marketRankingQuery: {},
}))
vi.mock('#/lib/hooks/query/useMarketTrend', () => ({
  default: () => queries.trend,
  marketTrendQuery: {},
}))
vi.mock('#/components/chart/treeMapChart', () => ({
  default: () => <div role="img" aria-label="트리맵" />,
}))
vi.mock('#/components/tooltip/customTooltip', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))

const Component = Route.options.component!

const rankingItem = (symbol: string, rank: number): MarketRanking => ({
  id: rank,
  symbol,
  shortName: symbol,
  marketCap: 1_000_000_000_000 - rank,
  regularMarketPrice: 100,
  regularMarketVolume: 1000,
  regularTradingValue: 100000,
  rank,
  snapshotDate: new Date(2026, 9, 24),
  createdAt: new Date(2026, 9, 24),
  change: 0,
  isNew: false,
})

const rankingData = (withPrevious: boolean): MarketRankingResponse => ({
  asOf: '2026-10-23',
  comparedTo: withPrevious ? '2026-10-22' : null,
  current: [rankingItem('NVDA', 1), rankingItem('AAPL', 2)],
  yesterday: withPrevious
    ? [rankingItem('NVDA', 1), rankingItem('AAPL', 2)]
    : [],
})

const trendData: MarketTrending[] = [
  {
    symbol: 'NVDA',
    shortName: 'NVDA',
    logoUrl: '',
    totalReturn2Y: 50,
    turnoverChange: 10,
    momentum: 30,
  },
]

const setQueries = (
  ranking: Partial<QueryState<MarketRankingResponse>>,
  trend: Partial<QueryState<MarketTrending[]>>,
) => {
  queries.ranking = {
    data: undefined,
    isPending: false,
    refetch: vi.fn(),
    ...ranking,
  }
  queries.trend = {
    data: undefined,
    isPending: false,
    refetch: vi.fn(),
    ...trend,
  }
}

// 라우터 플러그인이 컴포넌트를 지연 로딩으로 바꾸므로 먼저 불러 둔다.
// 첫 로딩은 부하가 걸리면 기본 hook 제한(10초)을 넘기므로 파일당 한 번, 넉넉한 제한으로 부른다
beforeAll(async () => {
  await Component.preload?.()
}, 30_000)

afterEach(() => {
  cleanup()
})

describe('시장 분석 영역별 상태', () => {
  it('불러오는 중에는 빈 화면 대신 제목과 영역별 로딩을 보여 준다', () => {
    setQueries({ isPending: true }, { isPending: true })
    render(<Component />)

    expect(screen.getByRole('heading', { name: '시장 분석' })).toBeTruthy()
    expect(screen.getByText('기준 거래일을 불러오는 중입니다')).toBeTruthy()
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('순위만 실패하면 거래 동향은 유지하고 순위만 다시 조회한다', () => {
    setQueries({}, { data: trendData })
    render(<Component />)

    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('순위 데이터를 불러올 수 없습니다')
    expect(screen.getByText('거래 동향')).toBeTruthy()
    expect(screen.queryByText('미국 시장 시가총액 순위')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(queries.ranking.refetch).toHaveBeenCalledOnce()
    expect(queries.trend.refetch).not.toHaveBeenCalled()
  })

  it('거래 동향만 실패하면 순위는 유지하고 거래 동향만 다시 조회한다', () => {
    setQueries({ data: rankingData(true) }, {})
    render(<Component />)

    expect(screen.getByText('미국 시장 시가총액 순위')).toBeTruthy()
    const alerts = screen.getAllByRole('alert')
    expect(alerts.map((alert) => alert.textContent).join(' ')).toContain(
      '거래 동향 데이터를 불러올 수 없습니다',
    )

    fireEvent.click(screen.getAllByRole('button', { name: '다시 시도' })[0])
    expect(queries.trend.refetch).toHaveBeenCalledOnce()
    expect(queries.ranking.refetch).not.toHaveBeenCalled()
  })

  it('이전 스냅샷이 없으면 순위는 보여 주고 비교만 비운다', () => {
    setQueries({ data: rankingData(false) }, { data: trendData })
    render(<Component />)

    expect(screen.getByText('2026.10.23(금) 미국 장 마감 기준')).toBeTruthy()
    expect(screen.getByText('미국 시장 시가총액 순위')).toBeTruthy()
    // 상승·하락 카드와 트리맵
    expect(screen.getAllByText('비교할 이전 데이터가 없습니다')).toHaveLength(3)
    expect(screen.queryByRole('img', { name: '트리맵' })).toBeNull()
  })

  it('이전 스냅샷이 있으면 트리맵을 그린다', () => {
    setQueries({ data: rankingData(true) }, { data: trendData })
    render(<Component />)

    expect(screen.getByRole('img', { name: '트리맵' })).toBeTruthy()
    expect(screen.queryByText('비교할 이전 데이터가 없습니다')).toBeNull()
  })
})
