'use client'

import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { MAX_PORTFOLIO_ASSETS } from '#/interface/schema/portfolio'
import useEtfInfos from '#/lib/hooks/query/useEtfInfos'
import PieChart from '#/components/chart/pieChart'
import CustomSelect from '#/components/select/customSelect'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Check, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { FieldError } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import { readCssColor } from '#/components/home/benchmarkChartModel'
import { twColor } from '#/lib/resource'
import { APEX_TOOLTIP_RESET_CLASS } from './backtestingChartModel'
import {
  describeAllocationGap,
  describePie,
  distributeEqually,
  isFullyAllocated,
  parseWeightInput,
  PIE_COLOR_KEYS,
  roundPercent,
} from './portfolioBuilderModel'

const LABEL_CLASS = 'text-sm font-medium leading-none text-foreground'
// 파이와 빈 상태가 같은 높이를 쓴다(M-3)
const PIE_HEIGHT_CLASS = 'h-72'

// 비중 입력칸. 지운 칸은 빈 채로 두고 0%로 계산한다. 균등 배분·초기화처럼 밖에서 값이 바뀌면
// 입력 중이던 글자 대신 새 값을 보인다(M-2)
function WeightInput({
  symbol,
  percent,
  onChange,
}: {
  symbol: string
  percent: number
  onChange: (percent: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const draftPercent = draft === null ? null : parseWeightInput(draft)
  const shown =
    draft !== null &&
    draftPercent !== null &&
    roundPercent(draftPercent) === roundPercent(percent)
      ? draft
      : String(roundPercent(percent))

  return (
    <Input
      type="number"
      min="0"
      max="100"
      step="1"
      inputMode="decimal"
      aria-label={`${symbol} 비중(%)`}
      value={shown}
      onChange={(e) => {
        const raw = e.currentTarget.value
        const next = parseWeightInput(raw)
        setDraft(raw)
        if (next !== null) onChange(next)
      }}
      className="w-24"
    />
  )
}

// 입력칸 바로 아래의 오류 한 줄. 사용자가 만진 뒤에만 생긴다(H-2)
function FieldErrorText({ id, error }: { id: string; error?: FieldError }) {
  if (!error?.message) return null
  return (
    <p id={id} className="text-sm text-red-700">
      {error.message}
    </p>
  )
}

function PortfolioBuilder() {
  const {
    register,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<PortfolioCreateSchemaType>()

  const {
    data: etfList,
    isLoading,
    isError,
    refetch: refetchEtfList,
  } = useEtfInfos({
    options: {},
  })

  const assetsWatch = useWatch({
    control,
    name: 'assets',
  })

  const ratioData = useMemo(
    () =>
      assetsWatch.map((asset) => ({
        label: asset.symbol,
        value: asset.weight * 100,
      })),
    [assetsWatch],
  )

  const totalWeight = useMemo(
    () => assetsWatch.reduce((acc, asset) => acc + asset.weight, 0),
    [assetsWatch],
  )

  const isAtLimit = assetsWatch.length >= MAX_PORTFOLIO_ASSETS
  const fullyAllocated = isFullyAllocated(totalWeight)
  const allocationGap = describeAllocationGap(totalWeight)

  function handleEtfSelect(value: string): void {
    const searchedEtf = etfList?.find((asset) => asset.symbol === value)

    if (searchedEtf) {
      setValue('assets', [
        ...assetsWatch,
        { symbol: searchedEtf.symbol, weight: 0, shares: 0 },
      ])
    }
  }

  const updateWeight = (symbol: string, weight: number) => {
    setValue(
      'assets',
      assetsWatch.map((asset) =>
        asset.symbol === symbol ? { ...asset, weight: weight / 100 } : asset,
      ),
      { shouldValidate: true },
    )
  }

  const removeAsset = (symbol: string) => {
    setValue(
      'assets',
      assetsWatch.filter((asset) => asset.symbol !== symbol),
      { shouldValidate: true },
    )
  }

  const distributeWeights = () => {
    const percents = distributeEqually(assetsWatch.length)
    setValue(
      'assets',
      assetsWatch.map((asset, index) => ({
        ...asset,
        weight: percents[index] / 100,
      })),
      { shouldValidate: true },
    )
  }

  const resetWeights = () => {
    setValue(
      'assets',
      assetsWatch.map((asset) => ({ ...asset, weight: 0 })),
      { shouldValidate: true },
    )
  }

  return (
    <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex flex-col w-full gap-6 bg-card rounded-xl border border-border p-6">
        <h2 className="text-lg font-medium tracking-tight">포트폴리오 구성</h2>

        {/* 라벨은 입력칸 위, 입력칸은 전체 폭. md 이상에서 이름과 시작 금액만 나란히 둔다(H-1) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="portfolioName" className={LABEL_CLASS}>
              포트폴리오 이름
            </label>
            <Input
              type="text"
              id="portfolioName"
              placeholder="포트폴리오의 이름을 입력하세요"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'portfolioName-error' : undefined}
              // register는 마운트 뒤 ref로 값을 넣어 서버 HTML에는 값이 없다. 첫 화면부터 보이게 초기값을 함께 준다(M-5)
              defaultValue={getValues('name')}
              {...register('name')}
            />
            <FieldErrorText id="portfolioName-error" error={errors.name} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="initialAmount" className={LABEL_CLASS}>
              시작 금액
            </label>
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm text-muted-foreground"
              >
                $
              </span>
              <Input
                id="initialAmount"
                type="number"
                className="pl-8"
                aria-invalid={!!errors.initialAmount}
                aria-describedby={
                  errors.initialAmount
                    ? 'initialAmount-error initialAmount-help'
                    : 'initialAmount-help'
                }
                defaultValue={getValues('initialAmount')}
                {...register('initialAmount', { valueAsNumber: true })}
              />
            </div>
            <p
              id="initialAmount-help"
              className="text-sm text-muted-foreground"
            >
              $10,000 ~ $1,000,000,000 (달러)
            </p>
            <FieldErrorText
              id="initialAmount-error"
              error={errors.initialAmount}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="monthlyContribution" className={LABEL_CLASS}>
              매달 적립액
            </label>
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm text-muted-foreground"
              >
                $
              </span>
              <Input
                id="monthlyContribution"
                type="number"
                className="pl-8"
                aria-invalid={!!errors.monthlyContribution}
                aria-describedby={
                  errors.monthlyContribution
                    ? 'monthlyContribution-error monthlyContribution-help'
                    : 'monthlyContribution-help'
                }
                defaultValue={getValues('monthlyContribution')}
                {...register('monthlyContribution', { valueAsNumber: true })}
              />
            </div>
            <p
              id="monthlyContribution-help"
              className="text-sm text-muted-foreground"
            >
              매달 말 목표 비중대로 추가로 삽니다. 없으면 0 · 최대 $10,000,000
            </p>
            <FieldErrorText
              id="monthlyContribution-error"
              error={errors.monthlyContribution}
            />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="description" className={LABEL_CLASS}>
              설명
            </label>
            <Input
              type="text"
              id="description"
              placeholder="포트폴리오의 설명을 입력하세요"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? 'description-error' : undefined
              }
              defaultValue={getValues('description')}
              {...register('description')}
            />
            <FieldErrorText id="description-error" error={errors.description} />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <span className={LABEL_CLASS}>ETF 선택</span>
            {/* 로딩은 선택 상자 높이의 스켈레톤, 오류는 한 줄 + 다시 시도(M-5) */}
            {isLoading ? (
              <div
                role="status"
                className="h-14 w-full rounded-md bg-muted animate-pulse motion-reduce:animate-none"
              >
                <span className="sr-only">ETF 목록을 불러오는 중입니다</span>
              </div>
            ) : isError ? (
              <div
                role="alert"
                className="flex min-h-14 flex-wrap items-center gap-3"
              >
                <p className="text-sm text-red-700">
                  ETF 목록을 불러오지 못했습니다.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refetchEtfList()}
                >
                  다시 시도
                </Button>
              </div>
            ) : (
              <CustomSelect
                disabled={isAtLimit}
                items={(etfList ?? [])
                  .filter(
                    (etf) =>
                      !assetsWatch.some((asset) => asset.symbol === etf.symbol),
                  )
                  .map((etf) => ({
                    value: etf.symbol,
                    label: `${etf.symbol} - ${etf.shortName}`,
                  }))}
                triggerClass="h-14"
                ariaLabel="ETF 선택"
                mode="single"
                value=""
                placeholder={
                  isAtLimit
                    ? `ETF는 최대 ${MAX_PORTFOLIO_ASSETS}개까지 담을 수 있습니다`
                    : 'ETF를 선택하세요'
                }
                onSelect={(value) => handleEtfSelect(value)}
              />
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h3 className="text-sm font-medium text-foreground">
              선택된 ETF ({assetsWatch.length}/{MAX_PORTFOLIO_ASSETS}개)
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <div className="flex items-center space-x-1 whitespace-nowrap ">
                <span className="text-muted-foreground">총 비중:</span>
                {/* 100%는 주 색 + 체크(초록은 상승에만 쓴다, docs/design/backtesting.md 결정 7).
                    아니면 남은·초과 비중을 글자로도 보인다(M-2) */}
                <span
                  className={twMerge(
                    'inline-flex items-center gap-1 font-semibold',
                    fullyAllocated ? 'text-primary' : 'text-red-700',
                  )}
                >
                  {fullyAllocated && <Check aria-hidden className="size-4" />}
                  {roundPercent(totalWeight * 100)}%
                  {allocationGap && (
                    <span className="font-normal">({allocationGap})</span>
                  )}
                </span>
              </div>
              {assetsWatch.length > 0 && (
                <Button
                  type="button"
                  onClick={distributeWeights}
                  variant="outline"
                  size="sm"
                >
                  균등 배분
                </Button>
              )}
              {assetsWatch.length > 0 && (
                <Button
                  type="button"
                  onClick={resetWeights}
                  variant="outline"
                  size="sm"
                >
                  비중 초기화
                </Button>
              )}
            </div>
          </div>

          {/* 합계가 맞지 않으면 파이는 입력대로 두고 문구로만 알린다(결정 9) */}
          {assetsWatch.length > 0 && !fullyAllocated && (
            <p className="text-sm text-red-700">
              비중 합계가 100%가 되어야 실행할 수 있습니다
            </p>
          )}

          {/* 종목은 최대 10개라 목록 안 스크롤 없이 페이지 흐름에 맡긴다(M-2) */}
          <ul className="flex flex-col gap-2 py-1">
            {assetsWatch.map((asset) => {
              const longName = etfList?.find(
                (info) => info.symbol === asset.symbol,
              )?.longName
              return (
                <li
                  key={asset.symbol}
                  className="flex flex-col gap-3 p-3 rounded-lg border border-border sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-sm">{asset.symbol}</span>
                    <span
                      className="text-xs text-muted-foreground line-clamp-2"
                      title={longName}
                    >
                      {longName}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <WeightInput
                      symbol={asset.symbol}
                      percent={asset.weight * 100}
                      onChange={(percent) =>
                        updateWeight(asset.symbol, percent)
                      }
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                    {/* 모바일은 48px, sm부터 36px 터치 영역 */}
                    <Button
                      type="button"
                      onClick={() => removeAsset(asset.symbol)}
                      variant="ghost"
                      size="icon"
                      className="ml-auto text-muted-foreground hover:text-red-700 sm:ml-0 sm:size-9"
                      aria-label={`${asset.symbol} 제거`}
                    >
                      <X aria-hidden />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>

          {assetsWatch.length === 0 && (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
              <p>ETF를 선택해서 포트폴리오를 구성해보세요</p>
            </div>
          )}
        </div>
      </div>

      {/* 2열에서 구성 카드 높이로 늘어나면 파이 아래가 비므로 내용 높이에서 멈춘다 */}
      <div className="flex flex-col self-start w-full bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-medium tracking-tight mb-4">
          포트폴리오 비중
        </h3>
        {assetsWatch.length > 0 && ratioData.some((item) => item.value > 0) ? (
          <PieChart
            series={ratioData.map((item) => item.value)}
            containerClass={`${PIE_HEIGHT_CLASS} ${APEX_TOOLTIP_RESET_CLASS}`}
            options={{
              chart: {
                type: 'pie',
                height: '100%',
                toolbar: { show: false },
                accessibility: { description: describePie(ratioData) },
              },
              dataLabels: {
                enabled: true,
                formatter: (val: number) => `${val.toFixed(1)}%`,
              },
              labels: ratioData.map((item) => item.label),
              // 오른쪽 범례는 좁은 열에서 파이를 줄여 아래를 비게 하므로 아래에 둔다
              legend: { show: true, position: 'bottom' },
              theme: { mode: 'light' },
              // 이웃한 슬라이스를 카드 배경색 경계로 나눈다
              stroke: { colors: [readCssColor('--card', '#ffffff')] },
              tooltip: {
                enabled: true,
                // 입력한 비중을 그대로(합계로 정규화하지 않고) 소수 첫째 자리까지 보인다
                custom: ({ seriesIndex }: { seriesIndex: number }) => {
                  const slice = ratioData[seriesIndex]
                  return `<div class="p-3 border border-border rounded-lg bg-card text-sm">
                    <div class="font-semibold text-foreground">${slice.label}</div>
                    <div class="mt-1"><span class="text-muted-foreground">비중</span> <span class="font-semibold text-foreground">${slice.value.toFixed(1)}%</span></div>
                  </div>`
                },
              },
              colors: ratioData.map((_, index) =>
                twColor(PIE_COLOR_KEYS[index % PIE_COLOR_KEYS.length]),
              ),
            }}
          />
        ) : (
          <div
            className={twMerge(
              'flex items-center justify-center border-2 border-dashed border-border rounded-lg',
              PIE_HEIGHT_CLASS,
            )}
          >
            <p className="text-muted-foreground text-sm">
              비중을 설정하면 차트가 표시됩니다
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default PortfolioBuilder
