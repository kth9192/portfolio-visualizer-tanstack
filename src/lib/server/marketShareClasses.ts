// 한 회사의 여러 주식 종류. 수집 원본(Yahoo 스크리너)은 종류마다 회사 전체 시가총액을
// 붙여 주므로, 순위·트리맵에서 같은 회사를 두 번 세지 않도록 대표 티커만 남긴다.
// 대표는 더 많이 거래되는 쪽이다. 회사 순위 사이트도 회사당 한 줄로 보여 준다.
const PRIMARY_BY_SECONDARY: Record<string, string> = {
  GOOG: 'GOOGL',
  'BRK-A': 'BRK-B',
}

// 대표 티커가 같이 있을 때만 다른 종류를 뺀다. 한쪽만 있으면 그대로 둔다
export function dropSecondaryShareClasses<T extends { symbol: string }>(
  rows: T[],
): T[] {
  const symbols = new Set(rows.map((row) => row.symbol))
  return rows.filter((row) => {
    const primary = PRIMARY_BY_SECONDARY[row.symbol]
    return !(primary && symbols.has(primary))
  })
}

// 원본 순위 순서를 유지한 채 빈 자리 없이 1부터 다시 매긴다
export function rerank<T extends { rank: number }>(rows: T[]): T[] {
  return [...rows]
    .sort((a, b) => a.rank - b.rank)
    .map((row, index) => ({ ...row, rank: index + 1 }))
}

// 같은 회사를 거르고 다시 매긴 뒤 상위 limit개만 남긴다.
// 수집은 여유 있게 받으므로(cap-tracker 50개) 거른 뒤에도 limit개를 채울 수 있다
export function pickDisplayedRanking<
  T extends { symbol: string; rank: number },
>(rows: T[], limit: number): T[] {
  return rerank(dropSecondaryShareClasses(rows)).slice(0, limit)
}
