// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import BenchmarkCharts from './benchmarkCharts'

const queries = vi.hoisted(() => ({
  benchmarks: {
    data: [
      { symbol: 'VTI', year_month: '2025-01', close: 100 },
      { symbol: 'VTI', year_month: '2025-02', close: 110 },
    ],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  },
  monthly: {
    data: undefined as undefined | Array<{
      symbol: string
      year_month: string
      adj_close: number
    }>,
    isLoading: false,
    isError: true,
    isFetching: false,
    refetch: vi.fn(),
  },
}))

vi.mock('#/lib/hooks/query/useBenchmarks', () => ({
  default: () => queries.benchmarks,
}))
vi.mock('#/lib/hooks/query/useBacktestingMonthly', () => ({
  default: () => queries.monthly,
}))
vi.mock('../chart/lineChart', () => ({
  default: () => <div role="img" aria-label="비교 차트" />,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  queries.monthly.data = undefined
  queries.monthly.isLoading = false
  queries.monthly.isError = true
  queries.monthly.isFetching = false
  queries.benchmarks.data = [
    { symbol: 'VTI', year_month: '2025-01', close: 100 },
    { symbol: 'VTI', year_month: '2025-02', close: 110 },
  ]
})

describe('추천 포트폴리오 데이터 상태', () => {
  it('실패해도 벤치마크를 유지하고 추천 데이터만 재조회한다', () => {
    render(<BenchmarkCharts />)

    expect(screen.getByRole('img', { name: '비교 차트' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain(
      '추천 포트폴리오 데이터를 불러올 수 없습니다',
    )
    expect(screen.queryByText('추천 포트폴리오 데이터를 불러오는 중입니다.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '추천 포트폴리오 다시 시도' }))
    expect(queries.monthly.refetch).toHaveBeenCalledOnce()
    expect(queries.benchmarks.refetch).not.toHaveBeenCalled()
  })

  it('로딩은 실패와 구분하고, 재조회 중에는 오류 안내를 제거한다', () => {
    const { rerender } = render(<BenchmarkCharts />)
    queries.monthly.isError = false
    queries.monthly.isLoading = true
    queries.monthly.isFetching = true
    rerender(<BenchmarkCharts />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('추천 포트폴리오 데이터를 불러오는 중입니다.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '추천 포트폴리오 다시 시도' })).toBeNull()
  })

  it('재조회 성공 후 오류를 지우고 추천 계열을 다시 표시한다', () => {
    const { rerender } = render(<BenchmarkCharts />)
    fireEvent.click(screen.getByRole('button', { name: '추천 포트폴리오 다시 시도' }))
    queries.monthly.isError = false
    queries.monthly.data = ['VTI', 'QQQ', 'VXUS', 'BND', 'TLT', 'IEF'].flatMap(
      (symbol) => [
        { symbol, year_month: '2025-01', adj_close: 100 },
        { symbol, year_month: '2025-02', adj_close: 110 },
      ],
    )
    rerender(<BenchmarkCharts />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/표시할 데이터가 없는 계열: .*3펀드 포트폴리오/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '표로 보기' }))
    expect(screen.getByRole('rowheader', { name: '3펀드 포트폴리오' })).toBeTruthy()
    expect(screen.getByRole('rowheader', { name: '성장 중심형' })).toBeTruthy()
  })

  it('성공한 빈 응답은 로딩이나 오류 대신 데이터 없음으로 안내한다', () => {
    queries.monthly.data = []
    queries.monthly.isError = false
    render(<BenchmarkCharts />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText('추천 포트폴리오 데이터를 불러오는 중입니다.')).toBeNull()
    expect(screen.getByText(/표시할 데이터가 없는 계열: .*3펀드 포트폴리오/)).toBeTruthy()
  })

  it('벤치마크가 비어도 추천 데이터를 기다리는 동안 빈 상태를 표시하지 않는다', () => {
    queries.benchmarks.data = []
    queries.monthly.isError = false
    queries.monthly.isLoading = true
    render(<BenchmarkCharts />)

    expect(screen.getByRole('status')).toBeTruthy()
    expect(screen.queryByText('표시할 데이터가 없습니다')).toBeNull()
  })
})
