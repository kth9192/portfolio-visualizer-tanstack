import type { PortfolioSimulationMonthData } from '#/interface/dto/portfolio'
import { MONTHS_PER_YEAR, periodReturns, sampleStdDev } from './metrics'

// 월별 시뮬레이션 결과에서 뽑는 분석 자료(포트폴리오 상세 화면·AI 분석 프롬프트가 같이 쓴다). 비율은 0~1

export interface YearlyReturn {
  year: string
  return: number
  // 이 해에 포함된 달 수(첫 해·마지막 해는 12보다 적을 수 있다)
  months: number
}

export interface Drawdown {
  depth: number
  peakMonth: string
  troughMonth: string
  // 고점 가치를 처음 다시 넘은 달. 기간 안에 회복하지 못했으면 null
  recoveryMonth: string | null
}

// etf_sector_weights·etf_holdings 행. weight는 그 ETF 안의 비율(0~1)이고 배치가 받은 현재 구성이다
export interface SectorRow {
  symbol: string
  sector: string
  weight: number
}

export interface HoldingRow {
  symbol: string
  name: string
  weight: number
}

// 포트폴리오 전체 대비 비율. 섹터·보유 종목 자료가 있는 ETF(주식 ETF)만 합산한다
export interface LookThrough {
  sectors: { sector: string; weight: number }[]
  // 여러 ETF에 같은 이름으로 들어 있으면 합산하고 sources에 모두 적는다
  holdings: { name: string; weight: number; sources: string[] }[]
  // 섹터 자료가 없는 종목(채권·현금성 등)과 그 비중 합
  uncovered: { symbols: string[]; weight: number }
}

// Yahoo 섹터 키 → 화면·프롬프트용 한국어(목록에 없는 키는 그대로 쓴다)
const SECTOR_LABELS: Record<string, string> = {
  technology: '기술',
  financial_services: '금융',
  healthcare: '헬스케어',
  consumer_cyclical: '경기소비재',
  consumer_defensive: '필수소비재',
  communication_services: '커뮤니케이션',
  industrials: '산업재',
  energy: '에너지',
  basic_materials: '소재',
  realestate: '부동산',
  utilities: '유틸리티',
}

// ETF 비중 × ETF 안의 섹터·종목 비중을 더해 포트폴리오가 실제로 무엇을 들고 있는지 근사한다.
// 보유 종목은 ETF마다 상위 몇 개만 있어 실제 합보다 작다. 자료가 하나도 없으면 null
export function lookThrough(
  assets: { symbol: string; weight: number }[],
  sectorRows: SectorRow[],
  holdingRows: HoldingRow[],
  maxHoldings = 10,
): LookThrough | null {
  const weightOf = new Map(assets.map((asset) => [asset.symbol, asset.weight]))
  const covered = new Set(
    sectorRows
      .map((row) => row.symbol)
      .filter((symbol) => weightOf.has(symbol)),
  )
  if (covered.size === 0) return null

  const sectors = new Map<string, number>()
  for (const row of sectorRows) {
    const weight = weightOf.get(row.symbol)
    if (weight === undefined) continue
    const label = SECTOR_LABELS[row.sector] ?? row.sector
    sectors.set(label, (sectors.get(label) ?? 0) + weight * row.weight)
  }

  const holdings = new Map<string, { weight: number; sources: string[] }>()
  for (const row of holdingRows) {
    const weight = weightOf.get(row.symbol)
    if (weight === undefined) continue
    const entry = holdings.get(row.name) ?? { weight: 0, sources: [] }
    entry.weight += weight * row.weight
    entry.sources.push(row.symbol)
    holdings.set(row.name, entry)
  }

  const uncoveredAssets = assets.filter((asset) => !covered.has(asset.symbol))
  return {
    sectors: [...sectors]
      .map(([sector, weight]) => ({ sector, weight }))
      .filter((s) => s.weight > 0)
      .sort((a, b) => b.weight - a.weight),
    holdings: [...holdings]
      .map(([name, entry]) => ({ name, ...entry }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, maxHoldings),
    uncovered: {
      symbols: uncoveredAssets.map((asset) => asset.symbol),
      weight: uncoveredAssets.reduce((sum, asset) => sum + asset.weight, 0),
    },
  }
}

// 연도별 수익률: 그해 마지막 달 가치 / 직전 해 마지막 달 가치(첫 해는 시작 달 가치) - 1
export function yearlyReturns(
  points: PortfolioSimulationMonthData[],
): YearlyReturn[] {
  const result: YearlyReturn[] = []
  let base = points[0]?.performanceValue ?? points[0]?.portfolioValue
  points.forEach((point, index) => {
    const year = point.yearMonth.slice(0, 4)
    const next = points.at(index + 1)
    if (next?.yearMonth.startsWith(year)) return
    const months = points.filter(
      (p, i) => i > 0 && p.yearMonth.startsWith(year),
    ).length
    if (base && base > 0 && months > 0) {
      result.push({
        year,
        return: (point.performanceValue ?? point.portfolioValue) / base - 1,
        months,
      })
    }
    base = point.performanceValue ?? point.portfolioValue
  })
  return result
}

// 최대 낙폭 구간. 낙폭이 없으면 null
export function maxDrawdown(
  points: PortfolioSimulationMonthData[],
): Drawdown | null {
  let peakIndex = 0
  let depth = 0
  let p = 0
  let t = 0
  for (let i = 0; i < points.length; i++) {
    const value = points[i].performanceValue ?? points[i].portfolioValue
    if (value > (points[peakIndex].performanceValue ?? points[peakIndex].portfolioValue))
      peakIndex = i
    const peak = points[peakIndex].performanceValue ?? points[peakIndex].portfolioValue
    const current = peak > 0 ? value / peak - 1 : 0
    if (current < depth) {
      depth = current
      p = peakIndex
      t = i
    }
  }
  if (depth === 0) return null
  const peakValue = points[p].performanceValue ?? points[p].portfolioValue
  const recovery = points
    .slice(t + 1)
    .find((point) => (point.performanceValue ?? point.portfolioValue) >= peakValue)
  return {
    depth,
    peakMonth: points[p].yearMonth,
    troughMonth: points[t].yearMonth,
    recoveryMonth: recovery?.yearMonth ?? null,
  }
}

// 달마다 그때까지의 고점 대비 하락률(0 이하). 고점이면 0이다
export function drawdownSeries(values: number[]): number[] {
  let peak = 0
  return values.map((value) => {
    peak = Math.max(peak, value)
    return peak > 0 ? value / peak - 1 : 0
  })
}

export interface MonthlyReturnRow {
  year: string
  // 1월~12월. 기간 밖이거나 첫 매수 달이면 null
  months: (number | null)[]
  annual: YearlyReturn | null
}

// 연·월 수익률 표(최근 연도가 위). 첫 달은 매수한 달이라 수익률이 없다
export function monthlyReturnRows(
  points: PortfolioSimulationMonthData[],
): MonthlyReturnRow[] {
  const annualByYear = new Map(
    yearlyReturns(points).map((row) => [row.year, row]),
  )
  const rows = new Map<string, MonthlyReturnRow>()
  points.forEach((point, index) => {
    const [year, month] = point.yearMonth.split('-')
    const row = rows.get(year) ?? {
      year,
      months: Array<number | null>(12).fill(null),
      annual: annualByYear.get(year) ?? null,
    }
    if (index > 0) row.months[Number(month) - 1] = point.monthlyReturn
    rows.set(year, row)
  })
  return [...rows.values()].sort((a, b) => b.year.localeCompare(a.year))
}

export interface RollingPoint {
  // values의 위치(창이 끝나는 달)
  index: number
  // 창 안의 연환산 수익률
  return: number
  // 창 안의 월 수익률 표본 표준편차 × √12
  volatility: number
}

// 직전 window개월 롤링 지표. values는 월말 가치(첫 값 = 시작 달)라 창 하나에 값 window+1개가 든다.
// 창이 차기 전 달은 내지 않는다. 수익률은 지표 타일의 CAGR·변동성과 같은 규칙(실제 개월 수로 연환산)
export function rollingStats(values: number[], window: number): RollingPoint[] {
  const result: RollingPoint[] = []
  for (let end = window; end < values.length; end++) {
    const start = values[end - window]
    if (!(start > 0)) continue
    const slice = values.slice(end - window, end + 1)
    result.push({
      index: end,
      return: (values[end] / start) ** (MONTHS_PER_YEAR / window) - 1,
      volatility:
        sampleStdDev(periodReturns(slice)) * Math.sqrt(MONTHS_PER_YEAR),
    })
  }
  return result
}

export interface DividendPriceRow {
  symbol: string
  year_month: string
  // 종가(수정 종가 아님). 주당 배당을 배당률로 바꾸는 기준
  close: number
  // 주당 배당. 배당이 없는 달은 0(DB에 NULL은 없다, 2026-11-10 조회). 없으면 0으로 본다
  dividend?: number
}

export interface DividendYear {
  year: string
  // 그해 받은 배당($)
  amount: number
  // amount ÷ 그해 시작 가치(직전 해 마지막 달 포트폴리오 가치, 첫 해는 시작 금액)
  yield: number
  // 그해 센 달 수(첫 해·마지막 해는 12보다 적을 수 있다)
  months: number
}

export interface DividendIncome {
  years: DividendYear[]
  // 마지막 12개월 배당($)과 그것 ÷ 마지막 달 가치. 센 달이 12개월 미만이면 null
  trailing: { amount: number; yield: number } | null
}

// 시뮬레이션 안에서 받은 배당 금액. 달 m의 배당 = 종목마다 (전달 말 보유 금액 × 그달 주당 배당 ÷ 전달 종가).
// 보유 금액은 리밸런싱 뒤 값이라 비중 변화가 반영된다. 첫 달은 매수한 달이라 세지 않는다(연·월 수익률 표와 같다).
// 가격이 수정 종가(배당 재투자)라 이 금액은 「받아서 다시 투자한 배당」이다. 지급 월 기준이라 배당락일과 몇 주 어긋날 수 있다
export function dividendIncome(
  points: PortfolioSimulationMonthData[],
  rows: DividendPriceRow[],
): DividendIncome {
  const byKey = new Map(
    rows.map((row) => [`${row.symbol}|${row.year_month}`, row]),
  )
  const monthly = points.slice(1).map((point, i) => {
    const prev = points[i]
    let amount = 0
    for (const [symbol, value] of Object.entries(prev.holdingValues ?? {})) {
      const close = byKey.get(`${symbol}|${prev.yearMonth}`)?.close ?? 0
      const dividend = byKey.get(`${symbol}|${point.yearMonth}`)?.dividend ?? 0
      if (close > 0) amount += (value * dividend) / close
    }
    return { yearMonth: point.yearMonth, amount }
  })

  const years: DividendYear[] = []
  let base = points[0]?.portfolioValue ?? 0
  monthly.forEach((month, i) => {
    const year = month.yearMonth.slice(0, 4)
    let entry = years.at(-1)
    if (entry?.year !== year) {
      entry = { year, amount: 0, yield: 0, months: 0 }
      years.push(entry)
    }
    entry.amount += month.amount
    entry.months += 1
    entry.yield = base > 0 ? entry.amount / base : 0
    // 그해 마지막 달이면 다음 해의 기준 가치로 넘긴다(points는 monthly보다 하나 앞선다)
    if (monthly[i + 1]?.yearMonth.slice(0, 4) !== year)
      base = points[i + 1].portfolioValue
  })

  const last = points.at(-1)
  const trailing =
    monthly.length >= MONTHS_PER_YEAR && last && last.portfolioValue > 0
      ? (() => {
          const amount = monthly
            .slice(-MONTHS_PER_YEAR)
            .reduce((sum, month) => sum + month.amount, 0)
          return { amount, yield: amount / last.portfolioValue }
        })()
      : null

  return { years, trailing }
}

// 월 → 그달 수익률(비율). 서로 다른 계열을 같은 달끼리 맞춰 비교할 때 쓴다
export type MonthlyReturns = Map<string, number>

// 월말 수준 값(가치·가격)을 월 수익률로. 첫 달은 기준이라 빠진다
export function toMonthlyReturns(
  levels: readonly { yearMonth: string; value: number }[],
): MonthlyReturns {
  const result: MonthlyReturns = new Map()
  for (let i = 1; i < levels.length; i++) {
    const prev = levels[i - 1].value
    if (prev > 0) result.set(levels[i].yearMonth, levels[i].value / prev - 1)
  }
  return result
}

// 두 계열에 모두 있는 달만 남겨 같은 순서의 배열로
export function alignReturns(
  a: MonthlyReturns,
  b: MonthlyReturns,
): [number[], number[]] {
  const xs: number[] = []
  const ys: number[] = []
  for (const [month, value] of a) {
    const other = b.get(month)
    if (other !== undefined) {
      xs.push(value)
      ys.push(other)
    }
  }
  return [xs, ys]
}

const mean = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length

// 표본 공분산(n-1)
const covariance = (xs: number[], ys: number[]) => {
  const mx = mean(xs)
  const my = mean(ys)
  return (
    xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0) / (xs.length - 1)
  )
}

// 피어슨 상관계수. 달이 3개 미만이거나 한쪽이 변하지 않으면 null
export function correlation(xs: number[], ys: number[]): number | null {
  if (xs.length < 3 || xs.length !== ys.length) return null
  const sx = Math.sqrt(covariance(xs, xs))
  const sy = Math.sqrt(covariance(ys, ys))
  if (!(sx > 0) || !(sy > 0)) return null
  return Math.max(-1, Math.min(1, covariance(xs, ys) / (sx * sy)))
}

export interface MarketSensitivity {
  // 벤치마크가 1% 움직일 때 평균 몇 % 움직였는가(월 수익률 회귀 기울기)
  beta: number
  // 젠슨 알파(무위험 수익률 0, 샤프와 같은 기준): (평균 월 수익률 - β × 벤치마크 평균) × 12
  alpha: number
  // 벤치마크로 설명되는 변동의 비율(상관계수²)
  r2: number
  // 계산에 쓴 달 수
  months: number
}

// 월 수익률 회귀. 같은 달이 12개월 미만이거나 벤치마크가 변하지 않으면 null
export function marketSensitivity(
  portfolio: MonthlyReturns,
  benchmark: MonthlyReturns,
): MarketSensitivity | null {
  const [ps, ms] = alignReturns(portfolio, benchmark)
  if (ps.length < MONTHS_PER_YEAR) return null
  const varM = covariance(ms, ms)
  const r = correlation(ps, ms)
  if (!(varM > 0) || r === null) return null
  const beta = covariance(ps, ms) / varM
  return {
    beta,
    alpha: (mean(ps) - beta * mean(ms)) * MONTHS_PER_YEAR,
    r2: r * r,
    months: ps.length,
  }
}
