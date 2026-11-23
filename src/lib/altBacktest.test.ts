import { describe, expect, it } from 'vitest'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { parseFollowups } from '#/lib/aiFollowup'
import {
  formatContributionParam,
  parseContributionParam,
  formatPeriodParams,
  formatWeightsParam,
  metricsFromValues,
  parsePeriodParams,
  parseToolArgs,
  parseWeightsParam,
  runAlternative,
  toToolResponse,
  validateAlternative,
} from './altBacktest'
import type { MonthlyPriceMap } from './finance/simulation'
import { simulateMonthlyPortfolio } from './finance/simulation'

const known = new Set(['VTI', 'BND', 'BIL', 'QQQ'])

describe('parseToolArgs', () => {
  it('형식이 틀리면 null', () => {
    expect(parseToolArgs({})).toBeNull()
    expect(parseToolArgs({ alternatives: [] })).toBeNull()
    expect(parseToolArgs({ alternatives: [{ assets: [{ symbol: 'VTI' }] }] })).toBeNull()
  })

  it('대안은 앞의 3개만 쓴다', () => {
    const alt = { assets: [{ symbol: 'VTI', weight: 100 }] }
    expect(parseToolArgs({ alternatives: [alt, alt, alt, alt] })).toHaveLength(3)
  })
})

describe('validateAlternative', () => {
  it('퍼센트를 0~1로 바꾸고 기호를 대문자로, 비중 0은 뺀다', () => {
    expect(
      validateAlternative(
        [
          { symbol: 'vti', weight: 70 },
          { symbol: 'BND', weight: 30 },
          { symbol: 'BIL', weight: 0 },
        ],
        known,
      ),
    ).toEqual({ ok: true, assets: [{ symbol: 'VTI', weight: 0.7 }, { symbol: 'BND', weight: 0.3 }] })
  })

  it('합이 100%(±0.01%p)가 아니면 거절', () => {
    expect(validateAlternative([{ symbol: 'VTI', weight: 33.33 }, { symbol: 'BND', weight: 66.67 }], known).ok).toBe(true)
    const result = validateAlternative([{ symbol: 'VTI', weight: 60 }, { symbol: 'BND', weight: 30 }], known)
    expect(result).toEqual({ ok: false, error: '비중 합이 100%가 아닙니다(90%)' })
  })

  it('없는 ETF·중복·음수·빈 구성·11종목을 거절', () => {
    expect(validateAlternative([{ symbol: 'ARKK', weight: 100 }], known)).toMatchObject({ ok: false, error: '앱에 없는 ETF입니다: ARKK' })
    expect(validateAlternative([{ symbol: 'VTI', weight: 50 }, { symbol: 'vti', weight: 50 }], known).ok).toBe(false)
    expect(validateAlternative([{ symbol: 'VTI', weight: 110 }, { symbol: 'BND', weight: -10 }], known).ok).toBe(false)
    expect(validateAlternative([{ symbol: 'VTI', weight: 0 }], known).ok).toBe(false)
    const many = Array.from({ length: 11 }, (_, i) => ({ symbol: `E${i}`, weight: 100 / 11 }))
    expect(validateAlternative(many, new Set(many.map((a) => a.symbol))).ok).toBe(false)
  })
})

// 3달: VTI 100→110→99, BND 100→101→102. BIL은 둘째 달부터만 있다
const priceMap: MonthlyPriceMap = {
  '2024-01': { VTI: 100, BND: 100 },
  '2024-02': { VTI: 110, BND: 101, BIL: 50 },
  '2024-03': { VTI: 99, BND: 102, BIL: 50.2 },
}
const months = ['2024-01', '2024-02', '2024-03']

describe('runAlternative', () => {
  it('원래 기간과 같은 달로 계산하고, 상세 화면 시뮬레이션과 같은 값을 낸다', () => {
    const assets = [{ symbol: 'VTI', weight: 0.5 }, { symbol: 'BND', weight: 0.5 }]
    const run = runAlternative({ priceMap, assets, initialAmount: 10000, monthlyContribution: 0, rebalanceFrequency: RebalanceFrequency.MONTHLY, months })
    const points = simulateMonthlyPortfolio({ priceMap, assets, initialAmount: 10000, rebalanceFrequency: RebalanceFrequency.MONTHLY })
    expect(run).toEqual({ metrics: metricsFromValues(points.map((p) => p.portfolioValue)) })
  })

  it('원래 기간을 다 덮지 못하는 ETF가 있으면 거절', () => {
    const run = runAlternative({
      priceMap,
      assets: [{ symbol: 'VTI', weight: 0.5 }, { symbol: 'BIL', weight: 0.5 }],
      initialAmount: 10000,
      monthlyContribution: 0,
      rebalanceFrequency: RebalanceFrequency.MONTHLY,
      months,
    })
    expect(run).toEqual({ error: 'BIL의 가격이 원래 기간(2024-01 ~ 2024-03)을 모두 덮지 못해 같은 기간으로 비교할 수 없습니다' })
  })

  it('원래 기간 밖의 달은 쓰지 않는다', () => {
    const wider: MonthlyPriceMap = { ...priceMap, '2024-04': { VTI: 200, BND: 200 } }
    const assets = [{ symbol: 'VTI', weight: 1 }]
    const args = { assets, initialAmount: 10000, monthlyContribution: 0, rebalanceFrequency: RebalanceFrequency.MONTHLY, months }
    expect(runAlternative({ ...args, priceMap: wider })).toEqual(runAlternative({ ...args, priceMap }))
  })
})

describe('toToolResponse', () => {
  it('지표는 퍼센트·소수 둘째 자리 글자로, 거절 대안은 이유로 보낸다', () => {
    const metrics = { totalReturn: 0.5, cagr: 0.1, mdd: -0.2, volatility: 0.15, sharpe: 0.667, sortino: null, calmar: 0.5 }
    expect(
      toToolResponse({
        original: metrics,
        alternatives: [
          { assets: [{ symbol: 'VTI', weight: 1 }], metrics, error: null },
          { assets: [{ symbol: 'BIL', weight: 1 }], metrics: null, error: '이유' },
        ],
      }),
    ).toEqual({
      original: { totalReturn: '50.00%', cagr: '10.00%', mdd: '-20.00%', volatility: '15.00%', sharpe: '0.67', sortino: '계산 불가', calmar: '0.50' },
      alternatives: [
        { assets: 'VTI 100%', metrics: { totalReturn: '50.00%', cagr: '10.00%', mdd: '-20.00%', volatility: '15.00%', sharpe: '0.67', sortino: '계산 불가', calmar: '0.50' } },
        { assets: 'BIL 100%', error: '이유' },
      ],
    })
  })
})

describe('비중 검색 인자', () => {
  it('퍼센트로 쓰고 다시 읽는다', () => {
    const assets = [{ symbol: 'VTI', weight: 0.3333 }, { symbol: 'BND', weight: 0.6667 }]
    expect(formatWeightsParam(assets)).toBe('VTI:33.33,BND:66.67')
    expect(parseWeightsParam('VTI:33.33,BND:66.67')).toEqual(assets)
  })

  it('형식·비중 규칙이 틀리면 null', () => {
    expect(parseWeightsParam(undefined)).toBeNull()
    expect(parseWeightsParam('VTI:50,BND')).toBeNull()
    expect(parseWeightsParam('VTI:50,BND:40')).toBeNull()
    expect(parseWeightsParam('<x>:100')).toBeNull()
  })
})

describe('parseFollowups와 backtests', () => {
  it('예전 항목(필드 없음)과 형식이 어긋난 backtests도 질문·답은 읽는다', () => {
    const items = parseFollowups([
      { question: 'q1', answer: 'a1', at: 't1' },
      { question: 'q2', answer: 'a2', at: 't2', backtests: { original: 'broken' } },
    ])
    expect(items).toEqual([
      { question: 'q1', answer: 'a1', at: 't1' },
      { question: 'q2', answer: 'a2', at: 't2', backtests: undefined },
    ])
  })
})

describe('기간·리밸런싱 검색 인자', () => {
  it('로컬 그달 1일과 yyyy-MM을 오간다', () => {
    const period = {
      startDate: new Date(2023, 9, 1),
      endDate: new Date(2026, 9, 1),
      rebalanceFrequency: RebalanceFrequency.QUARTERLY,
    }
    const params = formatPeriodParams(period)
    expect(params).toEqual({ start: '2023-10', end: '2026-10', rebalance: 'quarterly' })
    expect(parsePeriodParams(params)).toEqual(period)
  })

  it('하나라도 틀리면 null', () => {
    const ok = { start: '2023-10', end: '2026-10', rebalance: 'quarterly' }
    expect(parsePeriodParams({ ...ok, start: undefined })).toBeNull()
    expect(parsePeriodParams({ ...ok, start: '2023-13' })).toBeNull()
    expect(parsePeriodParams({ ...ok, end: '2023-10' })).toBeNull()
    expect(parsePeriodParams({ ...ok, rebalance: 'weekly' })).toBeNull()
  })
})

it('같은 비중의 대안은 적립액이 있어도 원래 운용 성과 지표와 같다', () => {
  const args = {
    priceMap,
    assets: [{ symbol: 'VTI', weight: 0.5 }, { symbol: 'BND', weight: 0.5 }],
    initialAmount: 10000,
    monthlyContribution: 500,
    rebalanceFrequency: RebalanceFrequency.ANNUALLY,
    months,
  }
  const points = simulateMonthlyPortfolio(args)
  expect(runAlternative(args)).toEqual({
    metrics: metricsFromValues(points.map((p) => p.performanceValue ?? p.portfolioValue)),
  })
})

describe('적립액 검색 인자', () => {
  it('0 이하는 생략하고 양수는 문자열로 쓴다', () => {
    expect(formatContributionParam(0)).toBeUndefined()
    expect(formatContributionParam(-1)).toBeUndefined()
    expect(formatContributionParam(500.25)).toBe('500.25')
  })

  it('범위 안 숫자를 읽고 잘못된 값은 0으로 읽는다', () => {
    expect(parseContributionParam('500.25')).toBe(500.25)
    expect(parseContributionParam('10000000')).toBe(10000000)
    for (const raw of [undefined, '', 'abc', 'NaN', 'Infinity', '-1', '10000001']) {
      expect(parseContributionParam(raw)).toBe(0)
    }
  })
})
