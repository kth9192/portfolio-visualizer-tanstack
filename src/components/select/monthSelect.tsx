"use client";

import { cn } from "#/lib/utils";
import CustomSelect from "./customSelect";

interface MonthSelectProps {
  value: number | undefined;
  // 화면마다 트리거 높이 등을 맞출 때 쓴다
  triggerClass?: string;
  ariaLabel?: string;
  // 이 달 뒤는 고를 수 없다(올해의 미래 달)
  maxMonth?: number;
  onSelectMonth: (month: number) => void;
}

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

function MonthSelect({
  value,
  triggerClass,
  ariaLabel,
  maxMonth,
  onSelectMonth,
}: MonthSelectProps) {
  return (
    <CustomSelect
      items={MONTHS.map((month) => ({
        label: `${month}월`,
        value: month,
        disabled: maxMonth !== undefined && month > maxMonth,
      }))}
      value={value}
      placeholder="월 선택"
      triggerClass={cn("bg-background text-foreground", triggerClass)}
      ariaLabel={ariaLabel}
      contentClass="h-100"
      mode="single"
      onSelect={(selected) => {
        onSelectMonth(selected);
      }}
    />
  );
}

export default MonthSelect;
