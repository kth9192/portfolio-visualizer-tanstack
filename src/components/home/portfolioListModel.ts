import { formatSignedPercent, formatUsd } from '#/lib/utils'

// 내 포트폴리오 목록의 표기 규칙.
// 근거: docs/design-review/m-3/02-designer.md 4.4·5절, 결정 docs/decisions.md 2026-10-21 M-3
// 목록에는 누적 수익률만 보인다. 결정 당시 cagr 등은 저장 시 0으로 고정돼 있었다(2026-10-22 해결, docs/done.md 「lib 정리·데이터 결함 수정」).

export type ReturnDirection = 'up' | 'down' | 'flat' | 'none'

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

// totalReturn은 이미 퍼센트 단위다(12.34 → +12.34%).
// 서버가 null을 0으로 바꾸므로 수익률·금액이 둘 다 0이면 계산값이 없는 것으로 본다
export const portfolioMetricsDisplay = ({
  totalReturn,
  finalAmount,
}: {
  totalReturn?: number | null
  finalAmount?: number | null
}) => {
  const missing =
    !isFiniteNumber(totalReturn) || (totalReturn === 0 && finalAmount === 0)

  if (missing) {
    return {
      amountText: '-',
      returnText: '-',
      direction: 'none' as ReturnDirection,
      missing,
    }
  }

  const returnText = formatSignedPercent(totalReturn)
  // 방향은 표시된 문자열로 정한다. 반올림해 0.00%면 보합이다
  const direction: ReturnDirection = returnText.startsWith('+')
    ? 'up'
    : returnText.startsWith('-')
      ? 'down'
      : 'flat'

  return {
    amountText: formatUsd(finalAmount),
    returnText,
    direction,
    missing,
  }
}

// 기간은 로컬 달력 기준 yyyy.MM ~ yyyy.MM. 조회 훅이 저장값을 로컬 자정으로 바꿔 준다(src/lib/calendarDate.ts).
// 두 날짜 중 하나라도 해석할 수 없으면 빈 문자열
type DateInput = Date | string | number | null | undefined

const toValidDate = (value: DateInput) => {
  if (value === null || value === undefined) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatYearMonth = (date: Date) =>
  `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`

export const formatPortfolioPeriod = (start: DateInput, end: DateInput) => {
  const startDate = toValidDate(start)
  const endDate = toValidDate(end)
  if (!startDate || !endDate) return ''
  return `${formatYearMonth(startDate)} ~ ${formatYearMonth(endDate)}`
}

export const initialAmountLabel = (value: number | null | undefined, monthly?: number) =>
  isFiniteNumber(value)
    ? `초기 ${formatUsd(value)}${isFiniteNumber(monthly) && monthly > 0 ? ` · 매달 ${formatUsd(monthly)}` : ''}`
    : ''

export const portfolioDisplayName = (name: string | null | undefined) =>
  name?.trim() || '이름 없음'

export const portfolioLinkLabel = (name: string | null | undefined) =>
  `${portfolioDisplayName(name)} 상세 보기`
