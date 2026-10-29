'use client'

import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import { MAX_PORTFOLIO_ASSETS } from '#/interface/schema/portfolio'
import useEtfInfos from '#/lib/hooks/query/useEtfInfos'
import PieChart from '#/components/chart/pieChart'
import CustomSelect from '#/components/select/customSelect'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Check } from 'lucide-react'
import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { FieldError } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import { distributeEqually, isFullyAllocated } from './portfolioBuilderModel'

const LABEL_CLASS = 'text-sm font-medium leading-none text-foreground'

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
    formState: { errors },
  } = useFormContext<PortfolioCreateSchemaType>()

  const {
    data: etfList,
    isLoading,
    isError,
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
        <h3 className="text-lg font-medium tracking-tight">포트폴리오 구성</h3>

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
              {...register('description')}
            />
            <FieldErrorText id="description-error" error={errors.description} />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <span className={LABEL_CLASS}>ETF 선택</span>
            {isLoading ? (
              <div className="text-sm text-muted-foreground">로딩 중...</div>
            ) : isError ? (
              <div className="text-sm text-red-700">오류가 발생했습니다</div>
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
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h4 className="text-sm font-medium text-foreground">
              선택된 ETF ({assetsWatch.length}/{MAX_PORTFOLIO_ASSETS}개)
            </h4>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <div className="space-x-1">
                <span className="text-muted-foreground">총 비중:</span>
                {/* 100%는 주 색 + 체크(초록은 상승에만 쓴다, docs/design/backtesting.md 결정 7) */}
                <span
                  className={twMerge(
                    'inline-flex items-center gap-1 font-semibold',
                    fullyAllocated ? 'text-primary' : 'text-destructive',
                  )}
                >
                  {fullyAllocated && <Check aria-hidden className="size-4" />}
                  {Math.round(totalWeight * 100 * 100) / 100}%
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
            <p className="text-sm text-destructive">
              비중 합계가 100%가 되어야 실행할 수 있습니다
            </p>
          )}

          <ul className="space-y-2 max-h-64 overflow-y-auto py-1">
            {assetsWatch.map((asset) => (
              <li
                key={asset.symbol}
                className="flex items-center justify-between p-3 rounded-xl border border-border"
              >
                <div className="flex flex-col">
                  <span className="font-medium text-sm">{asset.symbol}</span>
                  <span className="text-xs text-muted-foreground">
                    {
                      etfList?.find((info) => info.symbol === asset.symbol)
                        ?.longName
                    }
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={asset.weight * 100}
                    onInput={(e) =>
                      e.currentTarget.value &&
                      updateWeight(asset.symbol, Number(e.currentTarget.value))
                    }
                    className="w-20"
                  />
                  <span className="text-sm text-muted-foreground">%</span>
                  <Button
                    type="button"
                    onClick={() => removeAsset(asset.symbol)}
                    variant="destructive"
                    size="sm"
                    title="제거"
                  >
                    X
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {assetsWatch.length === 0 && (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-xl">
              <p>ETF를 선택해서 포트폴리오를 구성해보세요</p>
            </div>
          )}
        </div>
      </div>

      {/* 2열에서 구성 카드 높이로 늘어나면 파이 아래가 비므로 내용 높이에서 멈춘다 */}
      <div className="flex flex-col self-start w-full bg-card rounded-xl border border-border p-6">
        <h4 className="text-lg font-medium tracking-tight mb-4">
          포트폴리오 비중
        </h4>
        {assetsWatch.length > 0 && ratioData.some((item) => item.value > 0) ? (
          <div className="flex-1 min-h-0 h-40">
            <PieChart
              series={ratioData.map((item) => item.value)}
              containerClass="h-80"
              options={{
                chart: { type: 'pie', height: '100%', toolbar: { show: true } },
                dataLabels: {
                  enabled: true,
                  formatter: function (val: number) {
                    return val.toFixed(1) + '%'
                  },
                },
                labels: ratioData.map((item) => item.label),
                // 오른쪽 범례는 좁은 열에서 파이를 줄여 아래를 비게 하므로 아래에 둔다
                legend: { show: true, position: 'bottom' },
                theme: { mode: 'light' },
                tooltip: {
                  enabled: true,
                  custom: function ({ series, seriesIndex, w }) {
                    const ticker = w.config.labels[seriesIndex]
                    return `<div class="p-3 border border-border rounded-xl bg-card" style="font-family:Pretendard,sans-serif;font-size:13px;">
                                            <div class="font-semibold text-foreground">${ticker}</div>
                                            <div class="flex items-center mt-1">
                                              <span class="text-muted-foreground">비중: </span>
                                              <span class="ml-1 font-bold" style="color:#494fdf">${series[seriesIndex]}%</span>
                                            </div>
                                          </div>`
                  },
                },
                colors: [
                  '#494fdf',
                  '#00a87e',
                  '#376cd5',
                  '#ec7e00',
                  '#e61e49',
                  '#007bc2',
                  '#428619',
                  '#936d62',
                  '#b09000',
                  '#505a63',
                ],
              }}
            />
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center border-2 border-dashed border-border rounded-xl h-80">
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
