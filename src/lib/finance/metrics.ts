// 포트폴리오 성과 지표(월간 시뮬레이션 기준). 비율은 0~1 단위로 돌려준다(화면에서 ×100).
// 규칙(docs/decisions.md 2026-10-22 계산 버그):
// - 변동성은 월 수익률의 표본 표준편차(n-1)에 √12를 곱해 연환산한다
// - CAGR의 기간은 실제 개월 수 / 12다(연 단위 내림 아님)
// - 샤프 비율은 무위험 수익률 0으로 CAGR / 변동성이다

export const MONTHS_PER_YEAR = 12

// 이보다 작은 변동성은 부동소수점 오차로 보고 0으로 둔다(샤프 비율이 무한히 커지는 것을 막는다)
const VOLATILITY_EPSILON = 1e-12

/** 연속한 두 값 사이의 수익률. 값이 n개면 n-1개 */
export const periodReturns = (values: number[]): number[] => {
  const returns: number[] = []
  for (let i = 1; i < values.length; i++) {
    const prev = values[i - 1]
    if (prev > 0) returns.push(values[i] / prev - 1)
  }
  return returns
}

/** 표본 표준편차(n-1). 값이 2개 미만이면 0 */
export const sampleStdDev = (values: number[]): number => {
  if (values.length < 2) return 0
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const squared = values.reduce((sum, v) => sum + (v - mean) ** 2, 0)
  return Math.sqrt(squared / (values.length - 1))
}

/**
 * 연평균 성장률. cagr = (end / start)^(1 / years) - 1
 * years는 소수 연도(예: 35개월 = 2.9167년)
 */
export const calculateCAGR = (
  startVal: number,
  endVal: number,
  years: number,
): number => {
  if (startVal <= 0 || endVal <= 0 || years <= 0) return 0
  return Math.pow(endVal / startVal, 1 / years) - 1
}

/** 최대 낙폭(고점 대비 최대 하락률, 0 이하) */
export const calculateMaximumDrawdown = (values: number[]): number => {
  let peak = values[0] ?? 0
  let mdd = 0
  for (const value of values) {
    peak = Math.max(peak, value)
    if (peak > 0) mdd = Math.min(mdd, (value - peak) / peak)
  }
  return mdd
}

/**
 * 월 수익률 배열 → 연환산 수익률·변동성(퍼센트). 위험·수익 버블 차트용
 * 수익률은 복리(CAGR, 기간 = 수익률 개수 / 12), 변동성은 표본 표준편차 × √12
 */
export const annualizedReturnAndRisk = (monthlyReturns: number[]) => {
  if (monthlyReturns.length < 2)
    return { annualizedReturn: 0, annualizedRisk: 0 }
  const growth = monthlyReturns.reduce((acc, r) => acc * (1 + r), 1)
  const annualizedReturn =
    calculateCAGR(1, growth, monthlyReturns.length / MONTHS_PER_YEAR) * 100
  const annualizedRisk =
    sampleStdDev(monthlyReturns) * Math.sqrt(MONTHS_PER_YEAR) * 100
  return { annualizedReturn, annualizedRisk }
}

/**
 * 연환산 하방 편차. 목표 수익률 0 아래인 달만 제곱하고 전체 개월 수로 나눈 제곱근 × √12.
 * 수익률이 없으면 0
 */
export const downsideDeviation = (monthlyReturns: number[]): number => {
  if (monthlyReturns.length === 0) return 0
  const squared = monthlyReturns.reduce((sum, r) => sum + Math.min(r, 0) ** 2, 0)
  return Math.sqrt(squared / monthlyReturns.length) * Math.sqrt(MONTHS_PER_YEAR)
}

export interface RiskRatios {
  // CAGR ÷ 하방 편차(무위험 수익률 0, 샤프 비율과 같은 기준). 하락한 달이 없으면 null
  sortino: number | null
  // CAGR ÷ |MDD|. 낙폭이 없으면 null
  calmar: number | null
}

/** 월말 가치 배열로 소르티노·칼마 비율을 계산한다. 화면 지표(calculateMonthlyPortfolioMetrics)와 같은 CAGR·MDD를 쓴다 */
export const calculateRiskRatios = (values: number[]): RiskRatios => {
  const { cagr, mdd } = calculateMonthlyPortfolioMetrics(values)
  const downside = downsideDeviation(periodReturns(values))
  return {
    sortino: downside > VOLATILITY_EPSILON ? cagr / downside : null,
    calmar: mdd < 0 ? cagr / Math.abs(mdd) : null,
  }
}

/**
 * 금액가중수익률(IRR, 연환산). 달마다 contribution을 넣고 마지막 달 portfolioValue로 끝났다고 보고
 * 월 IRR을 이분법으로 풀어 연환산한다. 점이 2개 미만이거나 해가 구간 안에 없으면 null
 */
export const calculateMoneyWeightedReturn = (
  points: readonly { contribution: number; portfolioValue: number }[],
): number | null => {
  if (points.length < 2) return null
  const flows = points.map((point) => -point.contribution)
  flows[flows.length - 1] += points[points.length - 1].portfolioValue
  const npv = (r: number) =>
    flows.reduce((sum, flow, t) => sum + flow / (1 + r) ** t, 0)

  // 월 수익률 구간. 연 -99.98% ~ +4,000%. 더 넓히면 긴 기간(200개월+)에서 (1 + r) ** t가 0·∞로 넘쳐
  // NPV가 NaN이 되고 이분법이 하한으로 끌려간다(-0.99에서 실측, 2026-11-20)
  let lo = -0.5
  let hi = 1
  let npvLo = npv(lo)
  const npvHi = npv(hi)
  if (!Number.isFinite(npvLo) || !Number.isFinite(npvHi)) return null
  if (npvLo === 0) return (1 + lo) ** MONTHS_PER_YEAR - 1
  if (npvHi === 0) return (1 + hi) ** MONTHS_PER_YEAR - 1
  if (Math.sign(npvLo) === Math.sign(npvHi)) return null

  for (let i = 0; i < 200 && hi - lo >= 1e-12; i++) {
    const mid = (lo + hi) / 2
    const npvMid = npv(mid)
    if (npvMid === 0) return (1 + mid) ** MONTHS_PER_YEAR - 1
    if (Math.sign(npvMid) === Math.sign(npvLo)) {
      lo = mid
      npvLo = npvMid
    } else {
      hi = mid
    }
  }
  const r = (lo + hi) / 2
  return (1 + r) ** MONTHS_PER_YEAR - 1
}

/** 분석 기간 표기. 35 → '2년 11개월', 24 → '2년', 5 → '5개월', 0 → '-' */
export const formatPeriodMonths = (months: number): string => {
  if (!Number.isFinite(months) || months <= 0) return '-'
  const years = Math.floor(months / MONTHS_PER_YEAR)
  const rest = months % MONTHS_PER_YEAR
  if (years === 0) return `${rest}개월`
  return rest === 0 ? `${years}년` : `${years}년 ${rest}개월`
}

export interface PortfolioMetrics {
  totalReturn: number
  cagr: number
  mdd: number
  volatility: number
  sharpRatio: number
}

/**
 * 월말 포트폴리오 가치 배열(첫 값 = 시작 달)로 지표를 계산한다.
 * 기간(개월) = 값 개수 - 1
 */
export const calculateMonthlyPortfolioMetrics = (
  values: number[],
): PortfolioMetrics => {
  const empty = {
    totalReturn: 0,
    cagr: 0,
    mdd: 0,
    volatility: 0,
    sharpRatio: 0,
  }
  if (values.length < 2 || !(values[0] > 0)) return empty

  const start = values[0]
  const end = values[values.length - 1]
  const months = values.length - 1

  const totalReturn = end / start - 1
  const cagr = calculateCAGR(start, end, months / MONTHS_PER_YEAR)
  const mdd = calculateMaximumDrawdown(values)
  const rawVolatility =
    sampleStdDev(periodReturns(values)) * Math.sqrt(MONTHS_PER_YEAR)
  const volatility = rawVolatility < VOLATILITY_EPSILON ? 0 : rawVolatility
  const sharpRatio = volatility > 0 ? cagr / volatility : 0

  return { totalReturn, cagr, mdd, volatility, sharpRatio }
}
