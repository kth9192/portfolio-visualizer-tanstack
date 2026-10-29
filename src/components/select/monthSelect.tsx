"use client";

import { cn } from "#/lib/utils";
import CustomSelect from "./customSelect";

interface MonthSelectProps {
  value: number | undefined;
  // 화면마다 트리거 높이 등을 맞출 때 쓴다
  triggerClass?: string;
  ariaLabel?: string;
  onSelectMonth: (month: number) => void;
}

function MonthSelect({
  value,
  triggerClass,
  ariaLabel,
  onSelectMonth,
}: MonthSelectProps) {
  return (
    <CustomSelect
      items={[
        {
          label: "1월",
          value: 1,
        },
        {
          label: "2월",
          value: 2,
        },
        {
          label: "3월",
          value: 3,
        },
        {
          label: "4월",
          value: 4,
        },
        {
          label: "5월",
          value: 5,
        },
        {
          label: "6월",
          value: 6,
        },
        {
          label: "7월",
          value: 7,
        },
        {
          label: "8월",
          value: 8,
        },
        {
          label: "9월",
          value: 9,
        },
        {
          label: "10월",
          value: 10,
        },
        {
          label: "11월",
          value: 11,
        },
        {
          label: "12월",
          value: 12,
        },
      ]}
      value={value}
      placeholder="월 선택"
      triggerClass={cn("bg-background text-foreground", triggerClass)}
      ariaLabel={ariaLabel}
      contentClass="h-100"
      mode="single"
      onSelect={(value) => {
        onSelectMonth(value);
      }}
    />
  );
}

export default MonthSelect;
