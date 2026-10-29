import type { TwColorKey } from '#/lib/resource'

// 균등 배분: 정수 %로 나누고 나머지(100 mod n)는 목록 앞쪽부터 1%p씩 더한다.
// 버튼을 누를 때만 쓰고, 종목을 추가·삭제해도 다시 나누지 않는다(docs/design/backtesting.md 결정 6)
export function distributeEqually(count: number): number[] {
  if (count <= 0) return []
  const base = Math.floor(100 / count)
  const remainder = 100 - base * count
  return Array.from({ length: count }, (_, index) =>
    index < remainder ? base + 1 : base,
  )
}

// 스키마(portfolioAssetsSchema)와 같은 허용 오차로 합계 100%를 판정한다
export function isFullyAllocated(totalWeight: number): boolean {
  return Math.abs(totalWeight - 1) < 0.0001
}

// 비중 표시는 소수 둘째 자리까지(0.07 * 100 = 7.000000000000001 같은 부동소수점을 숨긴다)
export function roundPercent(percent: number): number {
  return Math.round(percent * 100) / 100
}

// 총 비중 옆 글자 보조. 100%면 null(체크 아이콘으로 보인다, 결정 7)
export function describeAllocationGap(totalWeight: number): string | null {
  if (isFullyAllocated(totalWeight)) return null
  const gap = roundPercent(Math.abs(1 - totalWeight) * 100)
  return totalWeight < 1 ? `남은 ${gap}%` : `${gap}% 초과`
}

// 비중 입력칸의 글자 → 퍼센트. 빈 칸은 0%로 계산하고, 숫자가 아니면 null(무시)
export function parseWeightInput(raw: string): number | null {
  if (raw.trim() === '') return 0
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

// 파이 색. 앞 6개는 Home 포트폴리오 색이고, 비슷한 색이 이웃하지 않게 둔다(M-3, 결정 8)
export const PIE_COLOR_KEYS = [
  'sky-600',
  'orange-600',
  'purple-700',
  'cyan-700',
  'amber-700',
  'pink-700',
  'lime-700',
  'blue-900',
  'stone-500',
  'fuchsia-500',
] as const satisfies readonly TwColorKey[]

// 스크린리더용 파이 요약: 「VTI 60%, BND 40%」
export function describePie(
  slices: { label: string; value: number }[],
): string {
  return `포트폴리오 비중: ${slices
    .map((slice) => `${slice.label} ${roundPercent(slice.value)}%`)
    .join(', ')}`
}
