'use client'

import type { RebalanceFrequency } from '#/interface/enum/rebanalceFrequency'
import { rebalanceOptions } from '#/interface/enum/rebanalceFrequency'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import CustomSelect from '#/components/select/customSelect'
import DateSelect from '#/components/select/dateSelect'
import { Field, FieldGroup, FieldLabel } from '#/components/ui/field'

import { Controller, useFormContext } from 'react-hook-form'

function PortfolioSetting() {
  const { control } = useFormContext<PortfolioCreateSchemaType>()

  return (
    <div className="flex flex-col bg-card rounded-xl border border-border p-6">
      <h3 className="text-lg font-medium tracking-tight mb-4">백테스팅 설정</h3>
      <FieldGroup>
        <Controller
          control={control}
          name="setting.startDate"
          render={({ field }) => (
            <Field>
              <FieldLabel>시작일</FieldLabel>
              <DateSelect
                value={field.value}
                onSelect={(value: Date) => field.onChange(value)}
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
                value={field.value}
                onSelect={(value: Date) => field.onChange(value)}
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
              />
            </Field>
          )}
        />
      </FieldGroup>
    </div>
  )
}

export default PortfolioSetting
