import { formatSignedPercent, formatUsd } from '#/lib/utils'

// 내 포트폴리오 목록의 표기 규칙.
// 근거: docs/design-review/m-3/02-designer.md 4.4·5절, 결정 docs/decisions.md 2026-10-21 M-3
// 저장 시 cagr·mdd·volatility·sharpRatio는 0으로 고정돼 있어(docs/plan.md 열린 작업) 목록에는 누적 수익률만 보인다.
// 기간 줄은 저장 날짜가 하루 앞당겨지는 결함(plan.md 열린 작업)이 고쳐질 때까지 보이지 않는다.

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

export const initialAmountLabel = (value: number | null | undefined) =>
  isFiniteNumber(value) ? `초기 ${formatUsd(value)}` : ''

export const portfolioDisplayName = (name: string | null | undefined) =>
  name?.trim() || '이름 없음'

export const portfolioLinkLabel = (name: string | null | undefined) =>
  `${portfolioDisplayName(name)} 상세 보기`
