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
function Harness({ onSubmit }: { onSubmit: () => void }) {
  const methods = useForm<PortfolioCreateSchemaType>({
    defaultValues: {
      name: '',
      initialAmount: 10000,
      assets: [
        { symbol: 'VTI', weight: 0.6, shares: 0 },
        { symbol: 'BND', weight: 0.4, shares: 0 },
      ],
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
    fireEvent.click(screen.getAllByTitle('제거')[0])

    expect(onSubmit).not.toHaveBeenCalled()
  })
})
