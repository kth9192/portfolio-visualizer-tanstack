import { describe, expect, it } from 'vitest'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import { calculateMonthlyPortfolioMetrics } from './metrics'
import { buildMonthlyPriceMap, simulateMonthlyPortfolio } from './simulation'
import fixture from './pvReference.fixture.json'

// Portfolio Visualizer(backtest-portfolio) 결과와 대조한다(2026-11-23 조회).
// 조건: 2017-01 ~ 2025-12, $10,000, 배당 재투자, 물가 보정 없음.
// PV의 시작 2017-01은 2016-12 말 가격에서 출발하므로 앱 쪽은 2016-12부터 넣는다.
// 가격은 같은 날 DB에서 뽑아 고정했다 — 이 테스트는 데이터가 아니라 계산 엔진을 지킨다.
// 샤프는 대조하지 않는다: PV는 단기국채 수익률을 빼고 앱은 무위험 0이다.
const cases = [
  {
    name: 'VTI 60 · VXUS 30 · BND 10, 연간',
    assets: { VTI: 0.6, VXUS: 0.3, BND: 0.1 },
    rebalance: RebalanceFrequency.ANNUALLY,
    pv: { cagr: 11.67, mdd: -24.33, volatility: 13.91 },
  },
  {
    name: 'VTI 60 · BND 40, 월간',
    assets: { VTI: 0.6, BND: 0.4 },
    rebalance: RebalanceFrequency.MONTHLY,
    pv: { cagr: 9.52, mdd: -20.65, volatility: 10.75 },
  },
  {
    name: 'QQQ 100',
    assets: { QQQ: 1 },
    rebalance: RebalanceFrequency.ANNUALLY,
    pv: { cagr: 20.91, mdd: -32.58, volatility: 18.8 },
  },
  {
    name: 'VTI 60 · BIL 40, 분기',
    assets: { VTI: 0.6, BIL: 0.4 },
    rebalance: RebalanceFrequency.QUARTERLY,
    pv: { cagr: 9.81, mdd: -15.14, volatility: 9.61 },
  },
  {
    name: 'VOO 40 · TLT 30 · IEF 30, 반기',
    assets: { VOO: 0.4, TLT: 0.3, IEF: 0.3 },
    rebalance: RebalanceFrequency.SEMIANNUALLY,
    pv: { cagr: 6.36, mdd: -23.29, volatility: 9.38 },
  },
  // 2026-11-24 추가한 ETF. PV 조회도 같은 날
  {
    name: 'VTI 40 · TLT 30 · GLD 15 · TIP 15, 연간',
    assets: { VTI: 0.4, TLT: 0.3, GLD: 0.15, TIP: 0.15 },
    rebalance: RebalanceFrequency.ANNUALLY,
    pv: { cagr: 8.57, mdd: -22.41, volatility: 9.44 },
  },
  {
    name: 'SCHD 60 · VNQ 20 · BND 20, 분기',
    assets: { SCHD: 0.6, VNQ: 0.2, BND: 0.2 },
    rebalance: RebalanceFrequency.QUARTERLY,
    pv: { cagr: 8.16, mdd: -18.28, volatility: 12.67 },
  },
]

const prices = fixture.prices as Record<string, number[]>
const priceMap = buildMonthlyPriceMap(
  fixture.months.flatMap((year_month, i) =>
    Object.keys(prices).map((symbol) => ({
      year_month,
      symbol,
      adj_close: prices[symbol][i],
    })),
  ),
)

describe('Portfolio Visualizer 대조', () => {
  it.each(cases)('$name', ({ assets, rebalance, pv }) => {
    const months = simulateMonthlyPortfolio({
      priceMap,
      assets: Object.entries(assets).map(([symbol, weight]) => ({
        symbol,
        weight,
      })),
      initialAmount: 10000,
      rebalanceFrequency: rebalance,
    })
    expect(months).toHaveLength(109)
    const m = calculateMonthlyPortfolioMetrics(
      months.map((month) => month.performanceValue ?? month.portfolioValue),
    )
    // 허용 오차(%p): CAGR 0.1, MDD 0.5, 변동성 0.1. 2026-11-23 실제 최대 차이는 0.04·0.11·0.01
    expect(Math.abs(m.cagr * 100 - pv.cagr)).toBeLessThanOrEqual(0.1)
    expect(Math.abs(m.mdd * 100 - pv.mdd)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(m.volatility * 100 - pv.volatility)).toBeLessThanOrEqual(
      0.1,
    )
  })
})
