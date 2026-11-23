// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import PortfolioBuilder from './portfolioBuilder'

vi.mock('#/lib/hooks/query/useEtfInfos', () => ({
  default: () => ({ data: [], isLoading: false, isError: false }),
}))
vi.mock('#/components/chart/pieChart', () => ({ default: () => null }))

// 빌더는 백테스트 화면의 저장 폼(<form onSubmit={handleSave}>) 안에 있다
function Harness({
  onSubmit,
  assets = [
    { symbol: 'VTI', weight: 0.6, shares: 0 },
    { symbol: 'BND', weight: 0.4, shares: 0 },
  ],
}: {
  onSubmit: () => void
  assets?: PortfolioCreateSchemaType['assets']
}) {
  const methods = useForm<PortfolioCreateSchemaType>({
    defaultValues: {
      name: '',
      initialAmount: 10000,
      assets,
      setting: {
        startDate: new Date(2023, 9, 1),
        endDate: new Date(2026, 9, 1),
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      },
    },
  })
  return (
    <FormProvider {...methods}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <PortfolioBuilder />
      </form>
    </FormProvider>
  )
}

afterEach(cleanup)

describe('PortfolioBuilder 버튼', () => {
  it('비중 초기화와 제거는 저장 폼을 제출하지 않는다', () => {
    const onSubmit = vi.fn()
    render(<Harness onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole('button', { name: '비중 초기화' }))
    fireEvent.click(screen.getByRole('button', { name: 'VTI 제거' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('균등 배분은 정수 %로 나누고 나머지는 앞 종목에 더한다', () => {
    render(
      <Harness
        onSubmit={vi.fn()}
        assets={['VTI', 'VXUS', 'BND'].map((symbol) => ({
          symbol,
          weight: 0,
          shares: 0,
        }))}
      />,
    )
    expect(
      screen.getByText('비중 합계가 100%가 되어야 실행할 수 있습니다'),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '균등 배분' }))

    expect(
      screen
        .getAllByRole<HTMLInputElement>('spinbutton')
        // 시작 금액 입력은 빼고 종목별 비중 입력만 본다
        .filter((input) => !['initialAmount', 'monthlyContribution'].includes(input.id))
        .map((input) => input.value),
    ).toEqual(['34', '33', '33'])
    expect(
      screen.queryByText('비중 합계가 100%가 되어야 실행할 수 있습니다'),
    ).toBeNull()
  })

  it('비중 칸을 지우면 빈 칸으로 두고 0%로 계산한다', () => {
    render(<Harness onSubmit={vi.fn()} />)
    const vti = screen.getByRole<HTMLInputElement>('spinbutton', {
      name: 'VTI 비중(%)',
    })

    fireEvent.change(vti, { target: { value: '' } })
    expect(vti.value).toBe('')
    expect(screen.getByText('(남은 60%)')).toBeTruthy()

    // 밖에서 값이 바뀌면(균등 배분) 빈 칸 대신 새 값을 보인다
    fireEvent.click(screen.getByRole('button', { name: '균등 배분' }))
    expect(vti.value).toBe('50')
  })

  it('종목이 10개면 ETF 선택을 막는다', () => {
    render(
      <Harness
        onSubmit={vi.fn()}
        assets={Array.from({ length: 10 }, (_, index) => ({
          symbol: `E${index}`,
          weight: 0.1,
          shares: 0,
        }))}
      />,
    )
    expect(screen.getByText('선택된 ETF (10/10개)')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('combobox').disabled).toBe(true)
  })
})
