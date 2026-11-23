import z from 'zod'
import { MAX_PORTFOLIO_ASSETS } from '#/interface/schema/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { calculateMonthlyPortfolioMetrics, calculateRiskRatios } from '#/lib/finance/metrics'
import type { MonthlyPriceMap, SimulationAsset } from '#/lib/finance/simulation'
import { simulateMonthlyPortfolio } from '#/lib/finance/simulation'

// 후속 질문의 대안 백테스트(AI가 run_backtest 도구로 요청한다). 서버가 계산하고 화면이 비교표로 그린다.
// 기간·시작 금액·리밸런싱·적립액은 원래 포트폴리오와 같게 두고 비중만 바꾼다(docs/research.md 「AI 분석」)

// 도구 호출 한 번에 계산할 대안 수
export const MAX_ALTERNATIVES = 3

// 비중 합 허용 오차(퍼센트 포인트). 저장 규칙(portfolioAssetsSchema, 비율 ±0.0001)과 같다
const WEIGHT_SUM_TOLERANCE = 0.01

const metricsSchema = z.object({
  totalReturn: z.number(),
  cagr: z.number(),
  mdd: z.number(),
  volatility: z.number(),
  sharpe: z.number(),
  sortino: z.number().nullable(),
  calmar: z.number().nullable(),
})

// 비율은 모두 0~1(totalReturn도 비율이다 — 저장 지표의 퍼센트 totalReturn과 다르다. sharpe·sortino·calmar는 배수)
export type BacktestMetrics = z.infer<typeof metricsSchema>

const assetSchema = z.object({ symbol: z.string(), weight: z.number() })

const alternativeSchema = z.object({
  // 비중 0~1. 계산을 거절한 대안은 AI가 보낸 그대로(검증 전) 남긴다
  assets: z.array(assetSchema),
  metrics: metricsSchema.nullable(),
  // 계산하지 않은 이유(계산했으면 null)
  error: z.string().nullable(),
})

export type AlternativeResult = z.infer<typeof alternativeSchema>

export const backtestsSchema = z.object({
  // 원래 포트폴리오를 대안과 같은 방법으로 다시 계산한 값
  original: metricsSchema,
  alternatives: z.array(alternativeSchema),
})

export type FollowupBacktests = z.infer<typeof backtestsSchema>

// AI가 보내는 도구 인자. 비중은 퍼센트(0~100)다
const toolArgsSchema = z.object({
  alternatives: z
    .array(z.object({ assets: z.array(z.object({ symbol: z.string(), weight: z.number() })) }))
    .min(1),
})

export type ToolAlternative = z.infer<typeof toolArgsSchema>['alternatives'][number]

// 도구 인자를 읽는다. 형식이 틀리면 null, 대안이 많으면 앞의 MAX_ALTERNATIVES개만 쓴다
export function parseToolArgs(args: unknown): ToolAlternative[] | null {
  const result = toolArgsSchema.safeParse(args)
  return result.success ? result.data.alternatives.slice(0, MAX_ALTERNATIVES) : null
}

export type ValidatedAlternative =
  | { ok: true; assets: SimulationAsset[] }
  | { ok: false; error: string }

// 퍼센트 비중 → 0~1 비중. 저장 규칙과 같게 본다: 합 100%, 10종목 이하, 중복 없음, 아는 ETF만.
// 비중 0인 종목은 뺀다(담지 않은 것과 같다)
export function validateAlternative(
  assets: { symbol: string; weight: number }[],
  knownSymbols: ReadonlySet<string>,
): ValidatedAlternative {
  const held = assets
    .map((asset) => ({ symbol: asset.symbol.trim().toUpperCase(), weight: asset.weight }))
    .filter((asset) => asset.weight !== 0)
  if (held.length === 0) return { ok: false, error: '담은 ETF가 없습니다' }
  if (held.length > MAX_PORTFOLIO_ASSETS) {
    return { ok: false, error: `ETF는 최대 ${MAX_PORTFOLIO_ASSETS}개까지 담을 수 있습니다` }
  }
  const unknown = held.filter((asset) => !knownSymbols.has(asset.symbol)).map((a) => a.symbol)
  if (unknown.length > 0) return { ok: false, error: `앱에 없는 ETF입니다: ${unknown.join(', ')}` }
  if (new Set(held.map((asset) => asset.symbol)).size !== held.length) {
    return { ok: false, error: '같은 ETF가 두 번 들어 있습니다' }
  }
  if (held.some((asset) => !(asset.weight > 0 && asset.weight <= 100))) {
    return { ok: false, error: '개별 비중은 0% 초과 100% 이하여야 합니다' }
  }
  const total = held.reduce((sum, asset) => sum + asset.weight, 0)
  if (Math.abs(total - 100) > WEIGHT_SUM_TOLERANCE) {
    return { ok: false, error: `비중 합이 100%가 아닙니다(${Number(total.toFixed(2))}%)` }
  }
  // 나눗셈 오차(66.67 / 100 = 0.6667000000000001)를 지운다
  const ratio = (percent: number) => Number((percent / 100).toFixed(6))
  return { ok: true, assets: held.map((asset) => ({ symbol: asset.symbol, weight: ratio(asset.weight) })) }
}

// 월말 가치 배열 → 비교 지표(상세 화면·분석 프롬프트와 같은 함수)
export function metricsFromValues(values: number[]): BacktestMetrics {
  const { totalReturn, cagr, mdd, volatility, sharpRatio } = calculateMonthlyPortfolioMetrics(values)
  const { sortino, calmar } = calculateRiskRatios(values)
  return { totalReturn, cagr, mdd, volatility, sharpe: sharpRatio, sortino, calmar }
}

// 대안을 원래 포트폴리오와 같은 달 범위로 계산한다. 상장이 늦거나 가격이 빠져 같은 달을 모두 덮지 못하면 거절한다
export function runAlternative({
  priceMap,
  assets,
  initialAmount,
  monthlyContribution,
  rebalanceFrequency,
  months,
}: {
  priceMap: MonthlyPriceMap
  assets: SimulationAsset[]
  initialAmount: number
  monthlyContribution: number
  rebalanceFrequency: RebalanceFrequency
  // 원래 포트폴리오가 계산된 달(오름차순)
  months: string[]
}): { metrics: BacktestMetrics } | { error: string } {
  const first = months.at(0)
  const last = months.at(-1)
  if (!first || !last) return { error: '원래 포트폴리오의 계산 기간이 없습니다' }
  const missing = assets
    // 맵 타입은 모든 키가 있다고 보지만 실제로는 없는 달·종목이 있다
    .filter((asset) => months.some((month) => !(Object.hasOwn(priceMap, month) && priceMap[month][asset.symbol] > 0)))
    .map((asset) => asset.symbol)
  if (missing.length > 0) {
    return {
      error: `${missing.join(', ')}의 가격이 원래 기간(${first} ~ ${last})을 모두 덮지 못해 같은 기간으로 비교할 수 없습니다`,
    }
  }
  // 원래 기간의 달만 남긴 가격으로 돌린다(다른 달이 섞이지 않게)
  const scoped: MonthlyPriceMap = Object.fromEntries(months.map((month) => [month, priceMap[month]]))
  const points = simulateMonthlyPortfolio({ priceMap: scoped, assets, initialAmount, monthlyContribution, rebalanceFrequency })
  return { metrics: metricsFromValues(points.map((point) => point.performanceValue ?? point.portfolioValue)) }
}

// 백테스트 화면의 비중 검색 인자: 「VTI:40,BND:30.5」(퍼센트)
export function formatWeightsParam(assets: SimulationAsset[]): string {
  return assets.map((asset) => `${asset.symbol}:${Number((asset.weight * 100).toFixed(2))}`).join(',')
}

// 검색 인자 → 0~1 비중. 형식·비중 규칙이 틀리면 null(화면은 무시하고 빈 폼으로 연다).
// 어떤 ETF가 있는지는 여기서 모른다 — 화면의 종목 목록·백테스트가 다시 막는다
export function parseWeightsParam(raw: string | undefined): SimulationAsset[] | null {
  if (!raw) return null
  const assets = raw.split(',').map((part) => {
    const [symbol = '', weight = ''] = part.split(':')
    return { symbol, weight: weight.trim() === '' ? Number.NaN : Number(weight) }
  })
  if (assets.some((asset) => !/^[A-Za-z.]{1,10}$/.test(asset.symbol.trim()) || !Number.isFinite(asset.weight))) {
    return null
  }
  const symbols = new Set(assets.map((asset) => asset.symbol.trim().toUpperCase()))
  const result = validateAlternative(assets, symbols)
  return result.ok ? result.assets : null
}

const percent = (ratio: number) => `${(ratio * 100).toFixed(2)}%`
const multiple = (value: number | null) => (value === null ? '계산 불가' : value.toFixed(2))

// 지표 표기. 모델 응답과 화면 비교표가 같은 글자를 쓴다(답의 숫자와 표가 어긋나지 않게)
export function formatMetrics(metrics: BacktestMetrics) {
  return {
    totalReturn: percent(metrics.totalReturn),
    cagr: percent(metrics.cagr),
    mdd: percent(metrics.mdd),
    volatility: percent(metrics.volatility),
    sharpe: multiple(metrics.sharpe),
    sortino: multiple(metrics.sortino),
    calmar: multiple(metrics.calmar),
  }
}

export const formatAssets = (assets: SimulationAsset[]) =>
  assets.map((asset) => `${asset.symbol} ${Number((asset.weight * 100).toFixed(2))}%`).join(', ')

// 도구 결과로 모델에 돌려줄 값
export function toToolResponse(backtests: FollowupBacktests): Record<string, unknown> {
  return {
    original: formatMetrics(backtests.original),
    alternatives: backtests.alternatives.map((alt) =>
      alt.metrics
        ? { assets: formatAssets(alt.assets), metrics: formatMetrics(alt.metrics) }
        : { assets: formatAssets(alt.assets), error: alt.error },
    ),
  }
}

export interface BacktestPeriod {
  // 로컬 달력 날짜(그달 1일). 백테스트 폼과 같은 기준이다(src/lib/calendarDate.ts)
  startDate: Date
  endDate: Date
  rebalanceFrequency: RebalanceFrequency
}

const REBALANCE_VALUES: readonly string[] = Object.values(RebalanceFrequency)

const yearMonth = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

// 비교표 링크의 기간·리밸런싱 검색 인자(「start=2023-10&end=2026-10&rebalance=quarterly」)
export function formatPeriodParams(period: BacktestPeriod) {
  return {
    start: yearMonth(period.startDate),
    end: yearMonth(period.endDate),
    rebalance: period.rebalanceFrequency,
  }
}

const parseYearMonth = (raw: string | undefined) => {
  const match = raw?.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : null
}

// 셋 중 하나라도 틀리거나 시작이 끝보다 늦지 않으면 null(화면은 기본 기간으로 연다).
// 고를 수 있는 범위(2000-01 ~ 지난달)는 여기서 보지 않는다 — 폼의 실행 조건이 다시 막는다
export function parsePeriodParams(params: {
  start?: string
  end?: string
  rebalance?: string
}): BacktestPeriod | null {
  const startDate = parseYearMonth(params.start)
  const endDate = parseYearMonth(params.end)
  const rebalance = params.rebalance
  if (!startDate || !endDate || !(startDate < endDate)) return null
  if (rebalance === undefined || !REBALANCE_VALUES.includes(rebalance)) return null
  return { startDate, endDate, rebalanceFrequency: rebalance as RebalanceFrequency }
}

// 백테스트 화면의 매달 적립액 검색 인자. 0이면 넣지 않는다(일시불 링크는 지금과 같다)
export function formatContributionParam(value: number): string | undefined {
  return value <= 0 ? undefined : String(value)
}

// 라우터가 검색 인자를 JSON으로 읽어 문자열·숫자 둘 다 온다. 틀리거나 범위 밖이면 0(일시불)
export function parseContributionParam(raw: string | number | undefined): number {
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 && value <= 10000000 ? value : 0
}
