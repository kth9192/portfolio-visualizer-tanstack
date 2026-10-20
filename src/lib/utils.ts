import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function deepMerge<T>(target: T, source: Partial<T>): T {
  if (typeof source !== 'object') return target

  const result = { ...target }

  Object.keys(source).forEach((key) => {
    const sourceVal = (source as Record<string, unknown>)[key]
    const targetVal = (result as Record<string, unknown>)[key]

    if (
      sourceVal &&
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      targetVal &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal)
    ) {
      ;(result as Record<string, unknown>)[key] = deepMerge(
        targetVal,
        sourceVal,
      )
    } else if (sourceVal !== undefined) {
      ;(result as Record<string, unknown>)[key] = sourceVal
    }
  })

  return result
}

export const formatWithCommas = (value: number | string): string => {
  const numericValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numericValue)) return ''
  return numericValue.toLocaleString('ko-KR')
}

// 금액·퍼센트 표기 규칙(docs/design-review/h-2/04-designer.md 9절).
// 숫자 구분이 실행 환경 로케일에 따라 바뀌지 않도록 en-US로 고정한다.
const twoDecimals = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

// 부호는 반올림된 결과로 정한다. 0.00이 되면 부호를 붙이지 않는다(-$0.00 방지).
const getSign = (value: number, absText: string) =>
  absText === '0.00' ? '' : value > 0 ? '+' : '-'

// $701.61, -$1,234.50, 값이 없으면 '-'
export const formatUsd = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) return '-'
  const absText = twoDecimals.format(Math.abs(value))
  return `${getSign(value, absText) === '-' ? '-' : ''}$${absText}`
}

// +$7.82, -$0.01, 0이면 $0.00
export const formatSignedUsd = (value: number | null | undefined): string => {
  if (!isFiniteNumber(value)) return '-'
  const absText = twoDecimals.format(Math.abs(value))
  return `${getSign(value, absText)}$${absText}`
}

// 퍼센트 단위 값을 받는다(-1.10 → -1.10%). 0이면 0.00%
export const formatSignedPercent = (
  value: number | null | undefined,
): string => {
  if (!isFiniteNumber(value)) return '-'
  const absText = twoDecimals.format(Math.abs(value))
  return `${getSign(value, absText)}${absText}%`
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
