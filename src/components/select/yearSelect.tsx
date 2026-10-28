"use client";

import { useMemo } from "react";
import { cn } from "#/lib/utils";
import CustomSelect from "./customSelect";

interface YearSelectProps {
  value: number | undefined;
  // 화면마다 트리거 높이 등을 맞출 때 쓴다
  triggerClass?: string;
  onSelectYear: (year: number) => void;
}

function YearSelect({ value, triggerClass, onSelectYear }: YearSelectProps) {
  const yearItem = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 1999;

    const years = [];

    for (let i = currentYear; i > startYear; i--) {
      years.push({ label: `${i}년`, value: i });
    }

    return years;
  }, []);

  return (
    <CustomSelect
      items={yearItem}
      mode="single"
      value={value}
      placeholder="연도 선택"
      triggerClass={cn("bg-background text-foreground", triggerClass)}
      contentClass="h-100"
      onSelect={(value) => {
        onSelectYear(value);
      }}
    />
  );
}

export default YearSelect;
