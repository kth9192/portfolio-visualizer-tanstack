import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import {
  portfolioAssetsSchema,
  portfolioSaveSchema,
} from '#/interface/schema/portfolio'
import { INITIAL_AMOUNT, PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import { parseContributionParam, parsePeriodParams, parseWeightsParam } from '#/lib/altBacktest'
import useSavePortfolio from '#/lib/hooks/mutation/useSavePortfolio'
import useBacktestingMonthly from '#/lib/hooks/query/useBacktestingMonthly'
import usePortfolio from '#/lib/hooks/query/usePortfolio'
import usePortfolioSimulationMonthly from '#/lib/hooks/usePortfolioSimulationMonthly'
import { showToast } from '#/components/toast/customToast'
import { calculateMonthlyPortfolioMetrics } from '#/lib/finance/metrics'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import PortfolioBuilder from '#/components/backtesting/portfolioBuilder'
import PortfolioMetrics from '#/components/backtesting/portfolioMetrics'
import PortfolioSetting from '#/components/backtesting/portfolioSetting'
import { getBacktestingResultStatus } from '#/components/backtesting/backtestingResultModel'
import { getActualStartDate } from '#/components/backtesting/backtestingChartModel'
import ReadinessChecklist from '#/components/backtesting/readinessChecklist'
import {
  getFirstHint,
  getReadinessItems,
  isReady,
} from '#/components/backtesting/backtestingReadinessModel'
import type { ReadinessKey } from '#/components/backtesting/backtestingReadinessModel'
import { titleDisplay } from '#/components/home/titleModel'
import { Info } from 'lucide-react'
import { AI_ANALYSIS_ANCHOR } from '#/components/portfolio/aiAnalysisSection'
import {
  createRunInput,
  DEFAULT_PERIOD_PRESET,
  getPeriodPresetRange,
  isSameRunInput,
} from '#/components/backtesting/backtestingRunModel'
import type { BacktestingRunInput } from '#/components/backtesting/backtestingRunModel'

const searchSchema = z.object({
  id: z.string().optional(),
  presetId: z.string().optional(),
  // AI 후속 질문의 대안 비중(「VTI:40,BND:60」, 퍼센트). 틀린 값은 무시한다(src/lib/altBacktest.ts)
  weights: z.string().optional(),
  // 대안 비교표 링크의 기간(yyyy-MM)·리밸런싱. weights와 함께 올 때만 쓰고, 셋 중 하나라도 틀리면 기본 기간으로 연다
  start: z.string().optional(),
  end: z.string().optional(),
  rebalance: z.string().optional(),
  // 매달 적립액은 weights 링크와 함께 올 때만 쓴다. 라우터가 검색 인자를 JSON으로 읽어 손으로 친 「500」은 숫자로 온다
  contribution: z.union([z.string(), z.number()]).optional(),
})

// 비중 검색 인자 → 폼 종목. 저장된 포트폴리오·프리셋이 있으면 그쪽이 우선한다
/** 저장 뒤 갈 곳: 목록, 또는 상세의 AI 분석 */
type SaveTarget = 'list' | 'ai'

const weightsToAssets = (weights: string) =>
  parseWeightsParam(weights)?.map((asset) => ({ ...asset, shares: 0 })) ?? null

export const Route = createFileRoute('/_authenticated/backtesting/')({
  head: () => ({ meta: [{ title: '백테스팅 | Portfolio Visualizer' }] }),
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const {
    id: portfolioId = '',
    presetId = '',
    weights = '',
    start,
    end,
    rebalance,
    contribution,
  } = Route.useSearch()
  // 비중 링크로 열 때만 그 기간을 쓴다(저장된 포트폴리오·프리셋은 각자의 값을 쓴다)
  const linkedPeriod =
    !portfolioId && !presetId && parseWeightsParam(weights)
      ? parsePeriodParams({ start, end, rebalance })
      : null

  const savePortfolioMutation = useSavePortfolio()
  // 저장 요청이 끝나기 전에 다시 누르면 같은 포트폴리오가 두 번 저장된다.
  // 상태(isSaving)는 렌더 뒤에야 반영되므로 같은 틱의 연속 클릭은 ref로 막는다(H-5)
  const savingRef = useRef(false)
  // 세션은 _authenticated의 beforeLoad가 서버·클라이언트에 같은 값으로 넣어 둔다. 클라이언트 세션 훅을 쓰면
  // 지연 로딩된 이 화면이 서버 HTML(세션 없음)과 다르게 그려져 hydration 오류가 났다(2026-10-29)
  const { session } = Route.useRouteContext()
  const { isGuest } = titleDisplay(session.user)
  // 어느 버튼으로 저장 중인지. 누른 버튼에만 「저장 중」을 보인다
  const [savingTarget, setSavingTarget] = useState<SaveTarget | null>(null)
  const isSaving = savingTarget !== null

  // 프리셋은 로컬 데이터라 첫 렌더의 기본값으로 바로 채운다(effect로 채우면 빈 폼이 먼저 보인다, M-5).
  // useForm은 첫 렌더의 기본값만 쓰므로, 화면을 연 채 다른 프리셋으로 바뀌는 경우는 아래 effect가 맡는다
  const defaultValues = useMemo(() => {
    const preset = PORTFOLIO_PRESETS.find((p) => p.id === presetId)
    return {
      name: preset?.name ?? '',
      initialAmount: INITIAL_AMOUNT,
      monthlyContribution:
        !portfolioId && !presetId && parseWeightsParam(weights)
          ? parseContributionParam(contribution)
          : 0,
      assets:
        preset?.assets ?? (portfolioId ? null : weightsToAssets(weights)) ?? [],
      // 열자마자 실행할 수 있게 기본 기간 프리셋(3년)으로 시작한다
      setting: linkedPeriod ?? {
        ...getPeriodPresetRange(DEFAULT_PERIOD_PRESET),
        rebalanceFrequency:
          preset?.rebalanceFrequency ?? RebalanceFrequency.MONTHLY,
      },
      description: preset?.description ?? '',
    }
    // linkedPeriod는 렌더마다 새 객체라 그 재료(검색 인자)를 의존성으로 둔다
  }, [presetId, portfolioId, weights, start, end, rebalance, contribution])

  const method = useForm<PortfolioCreateSchemaType>({
    mode: 'onChange',
    resolver: zodResolver(portfolioSaveSchema),
    defaultValues,
  })

  const { control, formState, watch, setValue, handleSubmit, trigger } = method

  const assetsWatch = useWatch({ control, name: 'assets' })
  const initialAmountWatch = useWatch({ control, name: 'initialAmount' })
  const monthlyContributionWatch = useWatch({ control, name: 'monthlyContribution' })
  const settingWatch = useWatch({ control, name: 'setting' })
  const nameWatch = useWatch({ control, name: 'name' })
  const descriptionWatch = useWatch({ control, name: 'description' })

  // 실행 가능 여부는 지금 입력값으로 판정한다. formState.errors는 「사용자가 만진 뒤 틀림」 표시에만 쓴다(H-2)
  const readinessItems = getReadinessItems({
    name: nameWatch,
    initialAmount: initialAmountWatch,
    monthlyContribution: monthlyContributionWatch,
    description: descriptionWatch,
    assets: assetsWatch,
    setting: settingWatch,
  })
  const canRun = isReady(readinessItems)
  const runHint = getFirstHint(readinessItems)
  const invalidKeys = new Set<ReadinessKey>(
    [
      formState.errors.name && 'name',
      formState.errors.initialAmount && 'initialAmount',
      formState.errors.monthlyContribution && 'monthlyContribution',
      formState.errors.description && 'description',
      formState.errors.assets && 'assetCount',
      formState.errors.assets && 'assetWeight',
      formState.errors.assets && 'totalWeight',
      formState.errors.setting && 'setting',
    ].filter((key): key is ReadinessKey => typeof key === 'string'),
  )

  // 결과는 실행 당시 입력(runInput)으로만 조회·계산한다. 입력이 바뀌면 결과를 두고 다시 실행을 안내한다
  const [runInput, setRunInput] = useState<BacktestingRunInput | null>(null)
  const [runId, setRunId] = useState(0)
  const currentInput: BacktestingRunInput = {
    assets: assetsWatch,
    initialAmount: initialAmountWatch,
    monthlyContribution: monthlyContributionWatch,
    setting: settingWatch,
  }
  const isStale = runInput !== null && !isSameRunInput(runInput, currentInput)

  // 새로 만들기·프리셋은 id가 없으므로 조회하지 않는다(빈 문자열을 uuid로 조회하면 서버 오류)
  const {
    data: portfolioData,
    isLoading: portfolioLoading,
    isError: portfolioLoadError,
  } = usePortfolio({
    id: portfolioId,
    options: { enabled: !!portfolioId },
  })
  // 원본을 불러온 경우에만 수정으로 본다(못 불러오면 저장을 막는다, saveThen)
  const isEditing = !!portfolioId && !!portfolioData

  // 백테스트는 월별 가격만 쓴다(일별 조회는 계산에 쓰이지 않아 없앴다, docs/done.md 「lib 정리·데이터 결함 수정」)
  const {
    data: monthlyPortfolioData,
    refetch: executeMonthlyBacktest,
    isFetching: backtestingLoading,
    isError: backtestingError,
  } = useBacktestingMonthly({
    req: {
      ticker: (runInput ?? currentInput).assets.map((asset) => asset.symbol),
      startDate: (runInput ?? currentInput).setting.startDate,
      endDate: (runInput ?? currentInput).setting.endDate,
      rebalanceFrequency: (runInput ?? currentInput).setting.rebalanceFrequency,
    },
    options: { enabled: runInput !== null, retry: false },
  })

  const portfolioSimulationMonthlyData = usePortfolioSimulationMonthly({
    data: runInput ? monthlyPortfolioData : undefined,
    initialAmount: runInput?.initialAmount ?? 0,
    monthlyContribution: runInput?.monthlyContribution ?? 0,
    setting: (runInput ?? currentInput).setting,
    assets: runInput?.assets ?? [],
  })

  const backtestingStatus = getBacktestingResultStatus({
    isLoading: backtestingLoading,
    isError: backtestingError,
    hasData: runInput !== null && monthlyPortfolioData !== undefined,
    canSimulate:
      runInput !== null &&
      runInput.initialAmount > 0 &&
      portfolioAssetsSchema.safeParse(runInput.assets).success,
    pointCount: portfolioSimulationMonthlyData.length,
  })
  // 입력이 실행 당시와 다르면 화면의 결과와 저장할 값이 어긋나므로 막는다
  const canSaveBacktest = backtestingStatus === 'ready' && !isStale

  // 저장된 포트폴리오나 프리셋 값을 폼에 채운다. 새로 만들 때의 기간은 defaultValues(기본 프리셋)를 쓴다.
  // 여기서 setting을 다시 오늘로 덮지 않는다(docs/done.md 「lib 정리·데이터 결함 수정」)
  useEffect(() => {
    if (portfolioId && portfolioData) {
      setValue('name', portfolioData.name)
      setValue('description', portfolioData.description ?? '')
      setValue('assets', portfolioData.assets)
      setValue('setting', portfolioData.setting)
      setValue('initialAmount', portfolioData.initialAmount)
      setValue('monthlyContribution', portfolioData.monthlyContribution)
      void trigger()
      return
    }

    const preset = PORTFOLIO_PRESETS.find((p) => p.id === presetId)
    if (presetId && preset) {
      setValue('name', preset.name)
      setValue('description', preset.description)
      setValue('assets', preset.assets)
      setValue('setting', {
        ...getPeriodPresetRange(DEFAULT_PERIOD_PRESET),
        rebalanceFrequency: preset.rebalanceFrequency,
      })
      setValue('initialAmount', INITIAL_AMOUNT)
      setValue('monthlyContribution', 0)
      void trigger()
      return
    }

    const weightAssets = portfolioId ? null : weightsToAssets(weights)
    if (weightAssets) {
      setValue('assets', weightAssets)
      setValue('monthlyContribution', parseContributionParam(contribution))
      const period = parsePeriodParams({ start, end, rebalance })
      if (period) setValue('setting', period)
      void trigger()
    }
  }, [portfolioId, portfolioData, presetId, weights, start, end, rebalance, contribution, setValue, trigger])

  useEffect(() => {
    if (portfolioLoadError) {
      showToast.error(
        '포트폴리오를 불러오지 못했습니다',
        '새로고침하거나 잠시 후 다시 시도해 주세요.',
      )
    }
  }, [portfolioLoadError])

  const handleBacktesting = useCallback(() => {
    if (!canRun) {
      showToast.error('포트폴리오가 유효하지 않습니다')
      return
    }
    const next = createRunInput(currentInput)
    // 같은 입력으로 다시 누르면(오류 후 재시도 등) 쿼리 키가 그대로라 직접 다시 조회한다
    if (runInput && isSameRunInput(runInput, next))
      void executeMonthlyBacktest()
    else setRunInput(next)
    setRunId((id) => id + 1)
  }, [canRun, currentInput, executeMonthlyBacktest, runInput])

  // handleSubmit은 폼 전체가 스키마를 통과해야 이 함수를 부른다. 여기서 formState.isValid를 다시 보면
  // 비중 링크로 연 폼에서 isValid가 아직 갱신되지 않아 저장이 막혔다(2026-11-20 확인)
  const saveThen = (target: SaveTarget) =>
    handleSubmit(async () => {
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

      if (savingRef.current) return
      savingRef.current = true
      setSavingTarget(target)

      // 화면의 성과 지표와 같은 함수·같은 데이터로 계산해 저장한다(이전에는 0으로 고정, docs/done.md 「lib 정리·데이터 결함 수정」).
      // 단위: totalReturn은 퍼센트, cagr·mdd·volatility는 비율(0~1), sharpRatio는 배수
      const { cagr, mdd, volatility, sharpRatio } =
        calculateMonthlyPortfolioMetrics(
          portfolioSimulationMonthlyData.map((item) => 1 + item.cumulativeReturn),
        )

      // 저장이 실패하면 알리고 이동하지 않는다(서버가 오류를 던진다)
      let savedId: string
      try {
        const saved = await savePortfolioMutation.mutateAsync({
          name: watch('name'),
          initialAmount: watch('initialAmount'),
          monthlyContribution: watch('monthlyContribution'),
          description: watch('description'),
          assets: watch('assets').map((asset) => ({
            symbol: asset.symbol,
            weight: asset.weight,
            shares: asset.shares,
          })),
          setting: {
            // 「최대」·상장 전 기간이 섞이면 입력 시작일과 실제 계산 시작 달이 다르다. 실제 달을 저장한다
            startDate: getActualStartDate(
              portfolioSimulationMonthlyData,
              watch('setting.startDate'),
            ),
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
        savedId = saved.id
      } catch {
        savingRef.current = false
        setSavingTarget(null)
        showToast.error(
          '포트폴리오를 저장하지 못했습니다',
          '잠시 후 다시 시도해 주세요.',
        )
        return
      }

      // 성공하면 목록으로 이동하므로 저장 중 상태를 풀지 않는다(이동 전 다시 누르지 못하게)
      showToast.success('포트폴리오가 저장되었습니다')
      if (target === 'ai') {
        // AI 분석은 저장된 포트폴리오에만 붙는다. 분석 시작은 상세의 버튼에 맡긴다(눌러야 Gemini를 부른다)
        await navigate({
          to: '/portfolio/$id',
          params: { id: savedId },
          search: { tab: 'composition' },
          hash: AI_ANALYSIS_ANCHOR,
        })
        return
      }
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
        {/* 저장된 포트폴리오를 열면 저장이 그 포트폴리오를 덮어쓴다는 것을 알린다(M-6) */}
        {isEditing && (
          <Badge variant="outline" className="mt-2 self-start">
            수정 중: {portfolioData.name}
          </Badge>
        )}
      </div>
      <FormProvider {...method}>
        <form onSubmit={saveThen('list')} className="flex flex-col gap-6 min-h-0">
          {/* 저장된 포트폴리오를 못 불러오면 토스트와 함께 화면에도 남긴다. 저장은 saveThen에서 막는다(M-5) */}
          {portfolioId && portfolioLoadError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/20 bg-card px-4 py-3 text-sm text-red-700"
            >
              저장된 포트폴리오를 불러오지 못했습니다. 새로고침해 주세요.
            </div>
          )}
          {/* 불러오는 동안 빈 폼이 보였다가 채워지지 않게 가린다(M-5) */}
          {portfolioLoading ? (
            <div
              role="status"
              className="h-[36rem] w-full rounded-xl bg-muted animate-pulse motion-reduce:animate-none"
            >
              <span className="sr-only">포트폴리오를 불러오는 중입니다</span>
            </div>
          ) : (
            <PortfolioBuilder />
          )}
          <PortfolioSetting>
            <ReadinessChecklist
              items={readinessItems}
              invalidKeys={invalidKeys}
            />
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                onClick={handleBacktesting}
                className="w-full h-auto min-h-12 whitespace-normal py-3"
                disabled={!canRun || backtestingLoading}
                aria-describedby="run-hint"
              >
                {backtestingLoading && <ButtonSpinner />}
                {backtestingLoading
                  ? '실행 중…'
                  : isStale
                    ? '다시 실행'
                    : '백테스트 실행'}
              </Button>
              {/* 막힌 이유 한 줄. 내용이 바뀔 때 읽히도록 비어 있어도 영역은 둔다 */}
              <p
                id="run-hint"
                aria-live="polite"
                className="text-sm text-muted-foreground empty:hidden"
              >
                {runHint}
              </p>
            </div>
          </PortfolioSetting>

          <PortfolioMetrics
            portfolioSimulationData={portfolioSimulationMonthlyData}
            backtestingStatus={backtestingStatus}
            onRetry={() => void executeMonthlyBacktest()}
            runInput={runInput}
            runId={runId}
            isStale={isStale}
          />

          {/* 삭제는 앱 밖 pg_cron 작업이 매일 03:00 KST에 한다. 문구는 Home과 같다(docs/research.md 「인증」, 결정 12) */}
          {isGuest && (
            <div
              role="note"
              className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground"
            >
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <p>
                <span className="font-medium">게스트 계정입니다.</span> 생성한 뒤
                하루가 지나면 그다음 새벽 3시에 저장한 포트폴리오와 함께 자동
                삭제됩니다.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              className="w-full h-auto min-h-12 whitespace-normal py-3"
              disabled={!canSaveBacktest || isSaving}
              aria-describedby="save-hint"
            >
              {savingTarget === 'list' && <ButtonSpinner />}
              {savingTarget === 'list'
                ? '저장 중…'
                : isEditing
                  ? '변경 내용 저장'
                  : '저장하기'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full h-auto min-h-12 whitespace-normal py-3"
              disabled={!canSaveBacktest || isSaving}
              aria-describedby="save-hint"
              onClick={saveThen('ai')}
            >
              {savingTarget === 'ai' && <ButtonSpinner />}
              {savingTarget === 'ai'
                ? '저장 중…'
                : isEditing
                  ? '변경 내용 저장하고 AI 분석'
                  : '저장하고 AI 분석'}
            </Button>
            <p
              id="save-hint"
              aria-live="polite"
              className="text-sm text-muted-foreground empty:hidden"
            >
              {/* 저장 가능하면 무엇이 함께 저장되는지, 막혔으면 이유를 같은 줄에서 말한다(M-6) */}
              {canSaveBacktest
                ? '백테스트를 실행한 결과(성과 지표)와 함께 저장됩니다'
                : isStale
                  ? '입력이 바뀌었습니다. 다시 실행하면 저장할 수 있습니다'
                  : backtestingStatus === 'idle' ||
                      backtestingStatus === 'loading'
                    ? '백테스트를 실행하면 저장할 수 있습니다'
                    : '분석 가능한 결과가 있어야 저장할 수 있습니다'}
            </p>
          </div>
        </form>
      </FormProvider>
    </section>
  )
}

// 버튼 글자 옆의 진행 표시. 버튼 이름에 섞이지 않게 장식으로만 둔다
function ButtonSpinner() {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground motion-reduce:animate-none"
    />
  )
}
