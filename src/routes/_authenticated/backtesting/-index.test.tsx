// @vitest-environment jsdom
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useFormContext, useWatch } from 'react-hook-form'
import type * as RouterModule from '@tanstack/react-router'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { Route } from './index'

const query = vi.hoisted(() => ({
  search: { id: 'saved', presetId: '' },
  data: undefined as PortfolioCreateSchemaType | null | undefined,
  refetch: vi.fn(),
  monthly: undefined as unknown[] | undefined,
  isFetching: false,
  points: [] as unknown[],
  save: vi.fn(),
  navigate: vi.fn(),
  backtestArgs: undefined as
    | { req: { ticker: string[] }; options?: { enabled?: boolean } }
    | undefined,
  isGuest: false,
  portfolioLoading: false,
  portfolioError: false,
}))

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof RouterModule>()),
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => query.search,
    useRouteContext: () => ({ session: { user: { isGuest: query.isGuest } } }),
  }),
  useNavigate: () => query.navigate,
}))
vi.mock('#/lib/hooks/query/usePortfolio', () => ({
  default: () => ({
    data: query.data,
    isLoading: query.portfolioLoading,
    isError: query.portfolioError,
  }),
}))
vi.mock('#/lib/hooks/query/useBacktestingMonthly', () => ({
  default: (args: typeof query.backtestArgs) => {
    query.backtestArgs = args
    return {
      data: query.monthly,
      refetch: query.refetch,
      isFetching: query.isFetching,
      isError: false,
    }
  },
}))
vi.mock('#/lib/hooks/usePortfolioSimulationMonthly', () => ({
  default: () => query.points,
}))
vi.mock('#/lib/hooks/mutation/useSavePortfolio', () => ({
  default: () => ({ mutateAsync: query.save }),
}))
vi.mock('#/components/toast/customToast', () => ({
  showToast: { error: vi.fn(), success: vi.fn() },
}))
vi.mock('#/components/backtesting/portfolioBuilder', () => ({
  default: function Builder() {
    const { register } = useFormContext<PortfolioCreateSchemaType>()
    return <input aria-label="포트폴리오 이름" {...register('name')} />
  },
}))
vi.mock('#/components/backtesting/portfolioSetting', () => ({
  // 실제 컴포넌트처럼 children(검증 목록·실행 버튼)을 설정 아래에 그린다
  default: function Setting({ children }: { children?: React.ReactNode }) {
    const { control } = useFormContext<PortfolioCreateSchemaType>()
    const setting = useWatch({ control, name: 'setting' })
    return (
      <>
        <output aria-label="백테스팅 설정">
          {setting.startDate.getFullYear()} / {setting.endDate.getFullYear()} /{' '}
          {setting.rebalanceFrequency}
        </output>
        {children}
      </>
    )
  },
}))
vi.mock('#/components/backtesting/portfolioMetrics', () => ({
  default: () => null,
}))

const Component = Route.options.component!
const saved: PortfolioCreateSchemaType = {
  name: '저장된 포트폴리오',
  description: '불러오기 검증',
  initialAmount: 20000,
  monthlyContribution: 0,
  assets: [{ symbol: 'VTI', weight: 1, shares: 0 }],
  setting: {
    startDate: new Date(2023, 9, 1),
    endDate: new Date(2026, 9, 1),
    rebalanceFrequency: RebalanceFrequency.QUARTERLY,
  },
}

// 라우터 플러그인이 컴포넌트를 지연 로딩으로 바꾸므로 먼저 불러 둔다.
// 첫 로딩은 부하가 걸리면 기본 hook 제한(10초)을 넘기므로 파일당 한 번, 넉넉한 제한으로 부른다
beforeAll(async () => {
  await Component.preload?.()
}, 30_000)

beforeEach(() => {
  query.search = { id: 'saved', presetId: '' }
  query.data = undefined
  query.refetch.mockClear()
  query.monthly = undefined
  query.isFetching = false
  query.points = []
  query.save = vi.fn()
  query.navigate = vi.fn()
  query.isGuest = false
  query.portfolioLoading = false
  query.portfolioError = false
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-22T12:00:00Z'))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('백테스트 폼 초기 검증', () => {
  it('비동기로 불러온 유효한 포트폴리오는 입력 변경 없이 실행할 수 있다', async () => {
    const { rerender } = render(<Component />)
    const before = await screen.findByRole<HTMLButtonElement>('button', {
      name: '백테스트 실행',
    })
    await act(async () => {})
    // 막힌 이유는 버튼 문구가 아니라 아래 한 줄로 알린다(H-2)
    expect(before.disabled).toBe(true)
    expect(before.getAttribute('aria-describedby')).toBe('run-hint')
    expect(document.getElementById('run-hint')?.textContent).toBe(
      '포트폴리오 이름을 입력하면 실행할 수 있습니다',
    )

    query.data = saved
    rerender(<Component />)
    const execute = await screen.findByRole<HTMLButtonElement>('button', {
      name: '백테스트 실행',
    })
    expect(execute.disabled).toBe(false)
    expect(
      screen.getByRole<HTMLInputElement>('textbox', {
        name: '포트폴리오 이름',
      }).value,
    ).toBe(saved.name)
    expect(screen.getByLabelText('백테스팅 설정').textContent).toBe(
      '2023 / 2026 / quarterly',
    )
    // 첫 실행은 그 순간의 입력으로 조회를 켠다
    expect(query.backtestArgs?.options?.enabled).toBe(false)
    fireEvent.click(execute)
    expect(query.backtestArgs?.options?.enabled).toBe(true)
    expect(query.backtestArgs?.req.ticker).toEqual(['VTI'])
    expect(query.refetch).not.toHaveBeenCalled()
    // 같은 입력으로 다시 누르면 같은 쿼리를 다시 조회한다
    fireEvent.click(screen.getByRole('button', { name: '백테스트 실행' }))
    expect(query.refetch).toHaveBeenCalledOnce()
  })

  it('불러온 비중이 잘못되면 검증 안내를 표시하고 실행을 막는다', async () => {
    query.data = {
      ...saved,
      assets: [{ symbol: 'VTI', weight: 1.2, shares: 0 }],
    }
    render(<Component />)
    await screen.findByText('종목별 비중 0% ~ 100%')
    expect(
      screen.getByRole<HTMLButtonElement>('button', {
        name: '백테스트 실행',
      }).disabled,
    ).toBe(true)
    expect(document.getElementById('run-hint')?.textContent).toBe(
      '종목별 비중을 0% ~ 100%로 맞추면 실행할 수 있습니다',
    )
    expect(query.refetch).not.toHaveBeenCalled()
  })

  it('프리셋은 기본 기간(지난달까지 3년)으로 채워 바로 실행할 수 있다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    render(<Component />)
    const execute = await screen.findByRole<HTMLButtonElement>('button', {
      name: '백테스트 실행',
    })
    expect(execute.disabled).toBe(false)
    expect(screen.getByText('종료 날짜가 시작 날짜보다 늦음')).toBeTruthy()
    expect(document.getElementById('run-hint')?.textContent).toBe('')
    expect(
      screen.getByRole<HTMLInputElement>('textbox', {
        name: '포트폴리오 이름',
      }).value,
    ).toBe('3펀드 포트폴리오')
    expect(screen.getByLabelText('백테스팅 설정').textContent).toBe(
      '2023 / 2026 / quarterly',
    )
  })

  it('조회 중에는 실행 버튼을 막고 실행 중으로 표시한다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    query.isFetching = true
    render(<Component />)
    const running = await screen.findByRole<HTMLButtonElement>('button', {
      name: '실행 중…',
    })
    expect(running.disabled).toBe(true)
  })

  it('저장 요청이 끝나기 전에는 다시 눌러도 한 번만 저장한다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    query.monthly = []
    query.points = [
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
    // 저장이 끝나지 않은 상태를 만든다
    query.save = vi.fn(() => new Promise(() => {}))
    render(<Component />)
    fireEvent.click(
      await screen.findByRole('button', { name: '백테스트 실행' }),
    )
    const save = await screen.findByRole<HTMLButtonElement>('button', {
      name: '저장하기',
    })
    fireEvent.click(save)
    fireEvent.click(save)
    await screen.findByRole('button', { name: '저장 중…' })
    expect(query.save).toHaveBeenCalledOnce()
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: '저장 중…' })
        .disabled,
    ).toBe(true)
  })

  it('「저장하고 AI 분석」은 저장한 포트폴리오 상세의 AI 분석으로 간다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    query.monthly = []
    query.points = [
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
    query.save = vi.fn(() => Promise.resolve({ id: 'new-id' }))
    render(<Component />)
    fireEvent.click(
      await screen.findByRole('button', { name: '백테스트 실행' }),
    )
    fireEvent.click(
      await screen.findByRole('button', { name: '저장하고 AI 분석' }),
    )
    await vi.waitFor(() => expect(query.navigate).toHaveBeenCalled())
    expect(query.save).toHaveBeenCalledOnce()
    expect(query.navigate).toHaveBeenCalledWith({
      to: '/portfolio/$id',
      params: { id: 'new-id' },
      search: { tab: 'composition' },
      hash: 'ai-analysis',
    })
  })

  it('저장된 포트폴리오를 열면 수정 중임을 보이고 저장 버튼을 「변경 내용 저장」으로 바꾼다', async () => {
    query.data = saved
    render(<Component />)
    expect(await screen.findByText('수정 중: 저장된 포트폴리오')).toBeTruthy()
    expect(screen.getByRole('button', { name: '변경 내용 저장' })).toBeTruthy()
    // 실행 전에는 막힌 이유를, 저장 버튼 아래 한 줄로 알린다
    expect(document.getElementById('save-hint')?.textContent).toBe(
      '백테스트를 실행하면 저장할 수 있습니다',
    )
  })

  it('새로 만들기는 수정 표시 없이 「저장하기」다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    render(<Component />)
    await screen.findByRole('button', { name: '저장하기' })
    expect(screen.queryByText(/^수정 중:/)).toBeNull()
  })

  it('저장된 포트폴리오를 불러오는 동안 폼 대신 스켈레톤을 보인다', async () => {
    query.portfolioLoading = true
    render(<Component />)
    expect(
      (
        await screen.findByText('포트폴리오를 불러오는 중입니다')
      ).parentElement?.getAttribute('role'),
    ).toBe('status')
    expect(
      screen.queryByRole('textbox', { name: '포트폴리오 이름' }),
    ).toBeNull()
  })

  it('저장된 포트폴리오를 못 불러오면 화면에 알림을 남긴다', async () => {
    query.portfolioError = true
    render(<Component />)
    expect((await screen.findByRole('alert')).textContent).toBe(
      '저장된 포트폴리오를 불러오지 못했습니다. 새로고침해 주세요.',
    )
  })

  it('게스트에게만 저장 버튼 근처에 자동 삭제를 안내한다', async () => {
    query.search = { id: '', presetId: 'three-fund' }
    const { rerender } = render(<Component />)
    await screen.findByRole('button', { name: '백테스트 실행' })
    expect(screen.queryByRole('note')).toBeNull()

    query.isGuest = true
    rerender(<Component />)
    expect(screen.getByRole('note').textContent).toContain(
      '그다음 새벽 3시에 저장한 포트폴리오와 함께 자동 삭제됩니다',
    )
  })
})
