'use client'

import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { rebalanceOptions } from '#/interface/enum/rebalanceFrequency'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import CustomSelect from '#/components/select/customSelect'
import DateSelect from '#/components/select/dateSelect'
import { Field, FieldGroup, FieldLabel } from '#/components/ui/field'

import type { ReactNode } from 'react'
import { Controller, useFormContext } from 'react-hook-form'

// children은 설정 아래에 붙는 실행 영역(검증 목록·실행 버튼)이다
function PortfolioSetting({ children }: { children?: ReactNode }) {
  const { control } = useFormContext<PortfolioCreateSchemaType>()

  return (
    <div className="flex flex-col bg-card rounded-xl border border-border p-6">
      <h3 className="text-lg font-medium tracking-tight mb-4">백테스팅 설정</h3>
      <FieldGroup className="md:grid md:grid-cols-3">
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
      {children && (
        <div className="flex flex-col gap-3 mt-6 pt-6 border-t border-border">
          {children}
        </div>
      )}
    </div>
  )
}

export default PortfolioSetting
