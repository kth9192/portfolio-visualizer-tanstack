'use client'

import {
  RebalanceFrequency,
  rebalanceOptions,
} from '#/interface/enum/rebanalceFrequency'
import type { PortfolioCreateSchemaType } from '#/interface/schema/portfolio'
import CustomSelect from '#/components/select/customSelect'
import DateSelect from '#/components/select/dateSelect'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '#/components/ui/form'
import { useEffect, useState } from 'react'
import { Controller, useFormContext } from 'react-hook-form'

function PortfolioSetting() {
  const { control } = useFormContext<PortfolioCreateSchemaType>()

  const [date, setDate] = useState<Date | undefined>(undefined)

  const [year] = useState<number | undefined>()
  const [month] = useState<number | undefined>()

  useEffect(() => {
    if (year === undefined || month === undefined) return
    setDate(new Date(year, month - 1, 1))
  }, [year, month])

  useEffect(() => {
    console.log(date)
  }, [date])

  return (
    <div className="flex flex-col bg-card rounded-xl border border-border p-6">
      <h3 className="text-lg font-medium tracking-tight mb-4">백테스팅 설정</h3>
      <div className="space-y-4">
        <FormField
          control={control}
          name="setting.startDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>시작일</FormLabel>

              <FormControl>
                <DateSelect
                  value={field.value}
                  onSelect={(value: Date) => field.onChange(value)}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="setting.endDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>종료일</FormLabel>

              <FormControl>
                <DateSelect
                  value={field.value}
                  onSelect={(value: Date) => field.onChange(value)}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            리밸런싱 주기
          </label>

          <Controller
            control={control}
            name="setting.rebalanceFrequency"
            render={({ field }) => {
              return (
                <CustomSelect<RebalanceFrequency>
                  items={rebalanceOptions}
                  value={field.value as RebalanceFrequency}
                  onSelect={(value: RebalanceFrequency) =>
                    field.onChange(value as RebalanceFrequency)
                  }
                  mode="single"
                />
              )
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default PortfolioSetting
