// 거래 동향 표의 참고 지표. 예측이 아니라 지금까지의 상태를 요약한다.
// 장기 선행 여부는 DB로 검사했지만 신호를 확인하지 못했다(docs/done.md 2026-10-26).

export interface TrendPoint {
  date: Date
  adjclose: number
  volume: number
}

export interface TrendMetrics {
  totalReturn2Y: number | null
  turnoverChange: number | null
  momentum: number | null
}

// 첫 데이터가 기간 시작보다 늦으면 그 기간 값으로 비교할 수 없다.
// 시작일이 주말·연휴에 걸려도 첫 거래일이 잡히도록 여유를 둔다.
const MAX_START_GAP_DAYS = 10
const DAY_MS = 24 * 60 * 60 * 1000
const QUARTER_DAYS = 63
const SKIP_DAYS = 21

const covers = (points: TrendPoint[], start: Date) =>
  points.length > 0 &&
  (points[0].date.getTime() - start.getTime()) / DAY_MS <= MAX_START_GAP_DAYS

const mean = (values: number[]) =>
  values.reduce((acc, value) => acc + value, 0) / values.length

const toPercent = (ratio: number) => Number(((ratio - 1) * 100).toFixed(2))

// points는 날짜 오름차순
export function computeTrendMetrics(
  points: TrendPoint[],
  twoYearStart: Date,
  oneYearStart: Date,
): TrendMetrics {
  const last = points.at(-1)
  const totalReturn2Y =
    last && covers(points, twoYearStart)
      ? toPercent(last.adjclose / points[0].adjclose)
      : null

  const yearPoints = points.filter(
    (point) => point.date.getTime() >= oneYearStart.getTime(),
  )
  if (
    !covers(points, oneYearStart) ||
    yearPoints.length <= QUARTER_DAYS + SKIP_DAYS
  ) {
    return { totalReturn2Y, turnoverChange: null, momentum: null }
  }

  // 회전율 = 거래량 ÷ 발행주식 수. 발행주식 수가 거의 일정하면 두 기간의 회전율
  // 비율은 거래량 비율과 같다. 거래대금과 달리 주가 상승이 섞이지 않는다
  const turnoverChange = toPercent(
    mean(yearPoints.slice(-QUARTER_DAYS).map((point) => point.volume)) /
      mean(yearPoints.map((point) => point.volume)),
  )

  // 12-1 모멘텀: 단기 되돌림을 빼려고 최근 1개월(21거래일)은 제외한다
  const momentum = toPercent(
    yearPoints[yearPoints.length - 1 - SKIP_DAYS].adjclose /
      yearPoints[0].adjclose,
  )

  return { totalReturn2Y, turnoverChange, momentum }
}
