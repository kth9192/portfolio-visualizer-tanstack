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
