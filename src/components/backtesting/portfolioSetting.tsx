'use client'

import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { rebalanceOptions } from '#/interface/enum/rebalanceFrequency'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import CustomSelect from '#/components/select/customSelect'
import DateSelect from '#/components/select/dateSelect'
import { Button } from '#/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '#/components/ui/field'
import useEtfInfos from '#/lib/hooks/query/useEtfInfos'
import {
  describeDataStart,
  getLastSelectableMonth,
  getPeriodPresetRange,
  matchPeriodPreset,
  PERIOD_PRESETS,
} from './backtestingRunModel'
import type { PeriodPreset } from './backtestingRunModel'

import type { ReactNode } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'

// 이 화면의 Select는 Input(h-14)과 높이를 맞춘다. 공용 ui/select.tsx는 그대로 둔다(docs/design/backtesting.md 결정 1)
const INPUT_HEIGHT = 'h-14'

// children은 설정 아래에 붙는 실행 영역(검증 목록·실행 버튼)이다
function PortfolioSetting({ children }: { children?: ReactNode }) {
  const { control, setValue } = useFormContext<PortfolioCreateSchemaType>()
  const setting = useWatch({ control, name: 'setting' })
  // 연·월을 직접 고쳐 어느 프리셋과도 맞지 않으면 선택 표시가 없다
  const activePreset = matchPeriodPreset(setting.startDate, setting.endDate)
  // 지난달까지만 고를 수 있다(이번 달은 마감 전, 사용자 결정 2026-10-30)
  const maxMonth = getLastSelectableMonth()
  const assets = useWatch({ control, name: 'assets' })
  // 구성 카드와 같은 쿼리(캐시)라 추가 요청이 없다
  const { data: etfList } = useEtfInfos({ options: {} })
  const dataStartNotice = describeDataStart(
    assets.map((asset) => asset.symbol),
    new Map((etfList ?? []).map((etf) => [etf.symbol, etf.firstMonth])),
    setting.startDate,
  )

  const applyPreset = (preset: PeriodPreset) => {
    setValue(
      'setting',
      { ...setting, ...getPeriodPresetRange(preset) },
      { shouldValidate: true, shouldDirty: true },
    )
  }

  return (
    <div className="flex flex-col bg-card rounded-xl border border-border p-6">
      <h2 className="text-lg font-medium tracking-tight mb-4">백테스팅 설정</h2>
      <div
        role="group"
        aria-label="기간 프리셋"
        className="flex flex-wrap items-center gap-2 mb-4"
      >
        {PERIOD_PRESETS.map(({ value, label }) => (
          <Button
            key={label}
            type="button"
            size="sm"
            variant={activePreset === value ? 'default' : 'outline'}
            aria-pressed={activePreset === value}
            onClick={() => applyPreset(value)}
          >
            {label}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">
          종료는 지난달 기준
        </span>
      </div>
      <FieldGroup className="md:grid md:grid-cols-3">
        <Controller
          control={control}
          name="setting.startDate"
          render={({ field }) => (
            <Field>
              <FieldLabel>시작일</FieldLabel>
              <DateSelect
                label="시작일"
                value={field.value}
                onSelect={(value: Date) => field.onChange(value)}
                triggerClass={INPUT_HEIGHT}
                max={maxMonth}
              />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="setting.endDate"
          render={({ field }) => (
            <Field>
              <FieldLabel>종료일</FieldLabel>
              <DateSelect
                label="종료일"
                value={field.value}
                onSelect={(value: Date) => field.onChange(value)}
                triggerClass={INPUT_HEIGHT}
                max={maxMonth}
              />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="setting.rebalanceFrequency"
          render={({ field }) => (
            <Field>
              <FieldLabel>리밸런싱 주기</FieldLabel>
              <CustomSelect<RebalanceFrequency>
                items={rebalanceOptions}
                value={field.value}
                onSelect={(value: RebalanceFrequency) => field.onChange(value)}
                mode="single"
                triggerClass={INPUT_HEIGHT}
                ariaLabel="리밸런싱 주기"
              />
            </Field>
          )}
        />
      </FieldGroup>
      {dataStartNotice && (
        <p role="note" className="mt-3 text-sm text-muted-foreground">
          {dataStartNotice}
        </p>
      )}
      {children && (
        <div className="flex flex-col gap-3 mt-6 pt-6 border-t border-border">
          {children}
        </div>
      )}
    </div>
  )
}

export default PortfolioSetting
