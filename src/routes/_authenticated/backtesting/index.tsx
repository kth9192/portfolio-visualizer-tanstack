import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  portfolioAssetsSchema,
  portfolioSaveSchema,
} from '#/interface/schema/portfolio'
import { INITIAL_AMOUNT, PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import useSavePortfolio from '#/lib/hooks/mutation/useSavePortfolio'
import useBacktestingMonthly from '#/lib/hooks/query/useBacktestingMonthly'
import usePortfolio from '#/lib/hooks/query/usePortfolio'
import usePortfolioSimulationMonthly from '#/lib/hooks/usePortfolioSimulationMonthly'
import { showToast } from '#/components/toast/customToast'
import { calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'
import { Button } from '#/components/ui/button'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useMemo } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import { z } from 'zod'
import PortfolioBuilder from '#/components/backtesting/portfolioBuilder'
import PortfolioMetrics from '#/components/backtesting/portfolioMetrics'
import PortfolioSetting from '#/components/backtesting/portfolioSetting'
import { getBacktestingResultStatus } from '#/components/backtesting/backtestingResultModel'

const searchSchema = z.object({
  id: z.string().optional(),
  presetId: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/backtesting/')({
  head: () => ({ meta: [{ title: '백테스팅 | Portfolio Visualizer' }] }),
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const { id: portfolioId = '', presetId = '' } = Route.useSearch()

  const savePortfolioMutation = useSavePortfolio()

  const defaultValues = useMemo(
    () => ({
      name: '',
      initialAmount: INITIAL_AMOUNT,
      assets: [],
      setting: {
        startDate: new Date(),
        endDate: new Date(),
        rebalanceFrequency: RebalanceFrequency.MONTHLY,
      },
      description: '',
    }),
    [],
  )

  const method = useForm<PortfolioCreateSchemaType>({
    mode: 'onChange',
    resolver: zodResolver(portfolioSaveSchema),
    defaultValues,
  })

  const { control, formState, watch, setValue, handleSubmit, trigger } = method

  const assetsWatch = useWatch({ control, name: 'assets' })
  const startDateWatch = useWatch({ control, name: 'setting.startDate' })
  const endDateWatch = useWatch({ control, name: 'setting.endDate' })
  const rebalanceFrequencyWatch = useWatch({
    control,
    name: 'setting.rebalanceFrequency',
  })
  const initialAmountWatch = useWatch({ control, name: 'initialAmount' })
  const settingWatch = useWatch({ control, name: 'setting' })

  // 새로 만들기·프리셋은 id가 없으므로 조회하지 않는다(빈 문자열을 uuid로 조회하면 서버 오류)
  const { data: portfolioData, isError: portfolioLoadError } = usePortfolio({
    id: portfolioId,
    options: { enabled: !!portfolioId },
  })

  // 백테스트는 월별 가격만 쓴다(일별 조회는 계산에 쓰이지 않아 없앴다, docs/done.md 「lib 정리·데이터 결함 수정」)
  const {
    data: monthlyPortfolioData,
    refetch: executeMonthlyBacktest,
    isFetching: backtestingLoading,
    isError: backtestingError,
  } = useBacktestingMonthly({
    req: {
      ticker: assetsWatch.map((asset) => asset.symbol),
      startDate: startDateWatch,
      endDate: endDateWatch,
      rebalanceFrequency: rebalanceFrequencyWatch,
    },
    options: { enabled: false, retry: false },
  })

  const portfolioSimulationMonthlyData = usePortfolioSimulationMonthly({
    data: monthlyPortfolioData,
    initialAmount: initialAmountWatch,
    setting: settingWatch,
    assets: assetsWatch,
  })

  const backtestingStatus = getBacktestingResultStatus({
    isLoading: backtestingLoading,
    isError: backtestingError,
    hasData: monthlyPortfolioData !== undefined,
    canSimulate:
      initialAmountWatch > 0 &&
      portfolioAssetsSchema.safeParse(assetsWatch).success,
    pointCount: portfolioSimulationMonthlyData.length,
  })
  const canSaveBacktest = backtestingStatus === 'ready'

  // 저장된 포트폴리오나 프리셋 값을 폼에 채운다. 새로 만들 때의 기간은 defaultValues(오늘)를 쓴다.
  // 여기서 setting을 다시 오늘로 덮지 않는다(docs/done.md 「lib 정리·데이터 결함 수정」)
  useEffect(() => {
    if (portfolioId && portfolioData) {
      setValue('name', portfolioData.name)
      setValue('description', portfolioData.description ?? '')
      setValue('assets', portfolioData.assets)
      setValue('setting', portfolioData.setting)
      setValue('initialAmount', portfolioData.initialAmount)
      void trigger()
      return
    }

    const preset = PORTFOLIO_PRESETS.find((p) => p.id === presetId)
    if (presetId && preset) {
      setValue('name', preset.name)
      setValue('description', preset.description)
      setValue('assets', preset.assets)
      setValue('setting', {
        startDate: new Date(),
        endDate: new Date(),
        rebalanceFrequency: preset.rebalanceFrequency,
      })
      setValue('initialAmount', INITIAL_AMOUNT)
      void trigger()
    }
  }, [portfolioId, portfolioData, presetId, setValue, trigger])

  useEffect(() => {
    if (portfolioLoadError) {
      showToast.error(
        '포트폴리오를 불러오지 못했습니다',
        '새로고침하거나 잠시 후 다시 시도해 주세요.',
      )
    }
  }, [portfolioLoadError])

  useEffect(() => {
    console.warn(formState.errors)
  }, [formState.errors])

  const chartSeries = useMemo(() => {
    return [
      {
        name: 'Portfolio',
        data: portfolioSimulationMonthlyData.map((item) => ({
          x: new Date(item.yearMonth).getTime(),
          y: item.cumulativeReturnsPercent,
        })),
      },
    ]
  }, [portfolioSimulationMonthlyData])

  const handleBacktesting = useCallback(() => {
    if (!formState.isValid) {
      showToast.error('포트폴리오가 유효하지 않습니다')
      return
    }
    executeMonthlyBacktest()
  }, [executeMonthlyBacktest, formState.isValid])

  const handleSave = handleSubmit(async () => {
    if (!formState.isValid) {
      showToast.error('포트폴리오가 유효하지 않습니다')
      return
    }

    // 수정 중인데 원본을 불러오지 못했으면 빈 값으로 덮어쓰지 않는다
    if (portfolioId && !portfolioData) {
      showToast.error('불러오지 못한 포트폴리오는 저장할 수 없습니다')
      return
    }

    const lastItem = portfolioSimulationMonthlyData.at(-1)
    if (!canSaveBacktest || !lastItem) {
      showToast.error(
        '분석 가능한 백테스트 결과가 없어 저장할 수 없습니다',
        '기간을 확인하고 백테스트를 다시 실행해 주세요.',
      )
      return
    }

    // 화면의 성과 지표와 같은 함수·같은 데이터로 계산해 저장한다(이전에는 0으로 고정, docs/done.md 「lib 정리·데이터 결함 수정」).
    // 단위: totalReturn은 퍼센트, cagr·mdd·volatility는 비율(0~1), sharpRatio는 배수
    const { cagr, mdd, volatility, sharpRatio } =
      calculateMonthlyPortfolioMetrics(
        portfolioSimulationMonthlyData.map((item) => 1 + item.cumulativeReturn),
      )

    // 저장이 실패하면 알리고 이동하지 않는다(서버가 오류를 던진다)
    try {
      await savePortfolioMutation.mutateAsync({
        name: watch('name'),
        initialAmount: watch('initialAmount'),
        description: watch('description'),
        assets: watch('assets').map((asset) => ({
          symbol: asset.symbol,
          weight: asset.weight,
          shares: asset.shares,
        })),
        setting: {
          startDate: watch('setting.startDate'),
          endDate: watch('setting.endDate'),
          rebalanceFrequency: watch('setting.rebalanceFrequency'),
        },
        metrics: {
          totalReturn: lastItem.cumulativeReturnsPercent,
          cagr,
          mdd,
          volatility,
          sharpRatio,
          finalAmount: lastItem.portfolioValue,
        },
        ...(portfolioId ? { portfolio_id: portfolioId } : {}),
      })
    } catch {
      showToast.error(
        '포트폴리오를 저장하지 못했습니다',
        '잠시 후 다시 시도해 주세요.',
      )
      return
    }

    showToast.success('포트폴리오가 저장되었습니다')
    await navigate({ to: '/portfolio' })
  })

  return (
    <section className="flex flex-col w-full gap-10 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-medium tracking-tight text-foreground">
          ETF 포트폴리오 백테스팅
        </h1>
        <p className="text-sm text-muted-foreground">
          포트폴리오를 구성하고 과거 성과를 분석해보세요
        </p>
      </div>
      <FormProvider {...method}>
        <form onSubmit={handleSave} className="flex flex-col gap-6 min-h-0">
          <PortfolioBuilder />
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-6">
            <PortfolioSetting />
            <div className="flex flex-col min-w-0 w-full gap-6 bg-card rounded-xl border border-border p-6">
              <h4 className="text-lg font-medium tracking-tight">검증 상태</h4>
              <ul className="flex flex-col gap-2">
                {formState.errors.name && (
                  <li className="text-destructive text-sm">
                    {formState.errors.name.message}
                  </li>
                )}
                {formState.errors.initialAmount && (
                  <li className="text-destructive text-sm">
                    {formState.errors.initialAmount.message}
                  </li>
                )}
                {formState.errors.description && (
                  <li className="text-destructive text-sm">
                    {formState.errors.description.message}
                  </li>
                )}
                {formState.errors.assets && (
                  <li className="text-destructive text-sm">
                    {formState.errors.assets.message}
                  </li>
                )}
                {formState.errors.setting && (
                  <li className="text-destructive text-sm">
                    {formState.errors.setting.message}
                  </li>
                )}
              </ul>
              <Button
                type="button"
                onClick={handleBacktesting}
                className={twMerge(
                  'w-full h-auto min-h-12 whitespace-normal py-3',
                  !formState.isValid && 'bg-red-600',
                )}
                disabled={!formState.isValid}
              >
                {formState.isValid
                  ? '백테스트 실행'
                  : '날짜를 설정해 백테스트를 실행해보세요'}
              </Button>
            </div>
          </div>

          <PortfolioMetrics
            portfolioSimulationData={portfolioSimulationMonthlyData}
            chartSeries={chartSeries}
            backtestingStatus={backtestingStatus}
          />

          <div className="flex justify-center items-center">
            <Button
              type="submit"
              className={twMerge(
                'w-full h-auto min-h-12 whitespace-normal py-3',
                !canSaveBacktest && 'bg-red-600',
              )}
              disabled={!canSaveBacktest}
            >
              {!canSaveBacktest
                ? '시뮬레이션 결과를 생성하고 저장 활성화'
                : '저장하기'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </section>
  )
}
