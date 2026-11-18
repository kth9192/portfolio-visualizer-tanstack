"use client";

import { useMemo } from "react";
import { cn } from "#/lib/utils";
import CustomSelect from "./customSelect";

interface YearSelectProps {
  value: number | undefined;
  // 화면마다 트리거 높이 등을 맞출 때 쓴다
  triggerClass?: string;
  ariaLabel?: string;
  // 고를 수 있는 마지막 해(없으면 올해)
  maxYear?: number;
  onSelectYear: (year: number) => void;
}

// 마지막 해부터 2000년까지 내림차순
export function yearItems(lastYear: number) {
  const startYear = 1999;
  const years = [];
  for (let i = lastYear; i > startYear; i--) {
    years.push({ label: `${i}년`, value: i });
  }
  return years;
}

function YearSelect({
  value,
  triggerClass,
  ariaLabel,
  maxYear,
  onSelectYear,
}: YearSelectProps) {
  const yearItem = useMemo(
    () => yearItems(maxYear ?? new Date().getFullYear()),
    [maxYear],
  );

  return (
    <CustomSelect
      items={yearItem}
      mode="single"
      value={value}
      placeholder="연도 선택"
      triggerClass={cn("bg-background text-foreground", triggerClass)}
      ariaLabel={ariaLabel}
      contentClass="h-100"
      onSelect={(selected) => {
        onSelectYear(selected);
      }}
    />
  );
}

export default YearSelect;
