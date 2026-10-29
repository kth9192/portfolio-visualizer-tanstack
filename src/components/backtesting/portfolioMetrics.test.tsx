// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { TooltipProvider } from '#/components/ui/tooltip'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import type { BacktestingResultStatus } from './backtestingResultModel'
import PortfolioMetrics from './portfolioMetrics'

vi.mock('#/lib/hooks/query/useBenchmarks', () => ({
  default: () => ({ data: [], isError: false }),
}))
vi.mock('#/components/chart/lineChart', () => ({
  default: () => <div role="img" aria-label="백테스트 차트" />,
}))

const points: PortfolioSimulationMonthData[] = [
  {
    yearMonth: '2025-01',
    portfolioValue: 10000,
    cumulativeReturn: 0,
    cumulativeReturnsPercent: 0,
    monthlyReturn: 0,
  },
  {
    yearMonth: '2025-02',
    portfolioValue: 11000,
    cumulativeReturn: 0.1,
    cumulativeReturnsPercent: 10,
    monthlyReturn: 0.1,
  },
]

function Fixture({
  status,
  data = [],
  isStale = false,
  onRetry = () => {},
}: {
  status: BacktestingResultStatus
  data?: PortfolioSimulationMonthData[]
  isStale?: boolean
  onRetry?: () => void
}) {
  const form = useForm<PortfolioCreateSchemaType>({
    defaultValues: {
      name: '검증',
      initialAmount: 10000,
      assets: [{ symbol: 'A', weight: 1, shares: 0 }],
      setting: {
        startDate: new Date(2025, 0, 1),
        endDate: new Date(2025, 1, 1),
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      },
    },
  })
  return (
    <TooltipProvider>
      <FormProvider {...form}>
        <PortfolioMetrics
          portfolioSimulationData={data}
          backtestingStatus={status}
          runInput={null}
          runId={0}
          isStale={isStale}
          onRetry={onRetry}
        />
      </FormProvider>
    </TooltipProvider>
  )
}

beforeEach(() => vi.stubGlobal('requestAnimationFrame', vi.fn()))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('백테스트 결과 안내', () => {
  it('미실행 안내를 조회 후 데이터 없음 안내로 바꾼다', () => {
    const { rerender } = render(<Fixture status="idle" />)
    expect(screen.getByText('백테스트 결과가 표시됩니다.')).toBeTruthy()
    rerender(<Fixture status="empty" />)
    expect(screen.queryByText('백테스트 결과가 표시됩니다.')).toBeNull()
    expect(screen.getByRole('status').textContent).toContain(
      '월별 가격 데이터가 없습니다',
    )
    expect(screen.queryByRole('heading', { name: '성과 지표' })).toBeNull()
  })

  it('조회 오류는 오류 카드와 다시 시도 버튼으로 알린다', () => {
    const onRetry = vi.fn()
    render(<Fixture status="error" onRetry={onRetry} />)
    expect(screen.getByRole('alert').textContent).toContain(
      '백테스트를 실행하지 못했습니다',
    )
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('한 달 가격만 있으면 0 지표와 차트를 표시하지 않는다', () => {
    render(<Fixture status="insufficient" data={points.slice(0, 1)} />)
    expect(screen.getByRole('status').textContent).toContain('서로 다른 두 달')
    expect(screen.queryByRole('heading', { name: '성과 지표' })).toBeNull()
    expect(screen.queryByRole('img', { name: '백테스트 차트' })).toBeNull()
  })

  it('기간을 늘려 유효한 결과를 받으면 부족 안내를 지우고 성과를 표시한다', () => {
    const { rerender } = render(
      <Fixture status="insufficient" data={points.slice(0, 1)} />,
    )
    rerender(<Fixture status="ready" data={points} />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('heading', { name: '성과 지표' })).toBeTruthy()
    expect(screen.getByRole('img', { name: '백테스트 차트' })).toBeTruthy()
    expect(screen.getByText('+10.00%')).toBeTruthy()
  })

  it('입력이 실행 당시와 달라지면 결과를 두고 다시 실행을 안내한다', () => {
    const { rerender } = render(<Fixture status="ready" data={points} />)
    expect(screen.queryByText(/입력이 바뀌었습니다/)).toBeNull()
    rerender(<Fixture status="ready" data={points} isStale />)
    expect(screen.getByRole('status').textContent).toContain(
      '입력이 바뀌었습니다',
    )
    expect(screen.getByText('+10.00%')).toBeTruthy()
  })

  it('지표 타일은 6개이고 MDD에는 방향 색을 쓰지 않는다', () => {
    render(<Fixture status="ready" data={points} />)
    const names = screen.getAllByRole('term').map((term) => term.textContent)
    expect(names).toEqual([
      '누적 수익률',
      'MDD (최대 낙폭)',
      'CAGR (연평균 성장률)',
      '최종 금액',
      '변동성 (연간)',
      '샤프 비율',
    ])
    expect(screen.getByText('시작 $10,000.00')).toBeTruthy()
    const mdd = screen.getByText('MDD (최대 낙폭)').nextElementSibling
    expect(mdd?.className).toContain('text-foreground')
    expect(screen.getByRole('heading', { name: '누적 수익률' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '표로 보기' })).toBeTruthy()
  })
})
