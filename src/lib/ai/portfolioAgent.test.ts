import { describe, expect, it } from 'vitest'
import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'
import type { AnalysisContext } from './analysisContext'
import { buildAnalysisPrompt, buildFollowupContents } from './portfolioAgent'

const portfolio = {
  id: 'p1',
  name: '3펀드 포트폴리오',
  assets: [
    { id: 'a1', symbol: 'VTI', weight: 0.6 },
    { id: 'a2', symbol: 'BND', weight: 0.125 },
  ],
  setting: {
    // DB 날짜는 UTC 자정이다
    startDate: new Date('2011-01-01T00:00:00Z'),
    endDate: new Date('2026-10-01T00:00:00Z'),
    rebalanceFrequency: RebalanceFrequency.QUARTERLY,
  },
  metrics: {
    totalReturn: 371.37,
    cagr: 0.1035,
    mdd: -0.243,
    volatility: 0.1285,
    sharpRatio: 0.8051,
    finalAmount: 47136.96,
  },
} as unknown as PortfolioDTO

const context: AnalysisContext = {
  contribution: null,
  assets: [{ symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', category: 'Large Blend' }],
  yearlyReturns: [
    { year: '2011', return: 0.0123, months: 11 },
    { year: '2012', return: 0.1567, months: 12 },
  ],
  drawdown: { depth: -0.243, peakMonth: '2021-12', troughMonth: '2022-09', recoveryMonth: null },
  benchmarks: [
    { symbol: 'QQQ', totalReturn: 9.1, cagr: 0.18, mdd: -0.35, volatility: 0.2, sortino: 1.234, calmar: null },
  ],
  riskRatios: { sortino: 1.456, calmar: 0.426 },
  lookThrough: {
    sectors: [{ sector: '기술', weight: 0.186 }],
    holdings: [{ name: 'NVIDIA Corp', weight: 0.0428, sources: ['VTI', 'QQQ'] }],
    uncovered: { symbols: ['BND'], weight: 0.125 },
  },
}

describe('buildAnalysisPrompt', () => {
  const prompt = buildAnalysisPrompt(portfolio, context)

  it('비중(0~1)을 퍼센트로 쓴다', () => {
    expect(prompt).toContain('- VTI (60%)')
    expect(prompt).toContain('- BND (12.5%)')
  })

  it('기간은 yyyy.MM, 리밸런싱은 한국어', () => {
    expect(prompt).toContain('2011.01 ~ 2026.10')
    expect(prompt).toContain('리밸런싱: 분기별')
  })

  it('지표 단위를 맞춘다', () => {
    expect(prompt).toContain('CAGR(연평균 수익률): 10.35%')
    expect(prompt).toContain('MDD(최대 낙폭): -24.30%')
    expect(prompt).toContain('샤프 비율(무위험 수익률 0 기준): 0.81')
    expect(prompt).toContain('총 수익률: 371.37%')
  })

  it('종목 정보·연도별 수익률·낙폭 구간·벤치마크를 넣는다', () => {
    expect(prompt).toContain('- VTI (60%) — Vanguard Total Stock Market ETF, Large Blend')
    expect(prompt).toContain('- BND (12.5%)\n')
    expect(prompt).toContain('- 2011년: 1.23% (11개월)')
    expect(prompt).toContain('- 2012년: 15.67%\n')
    expect(prompt).toContain('2021.12 고점 → 2022.09 저점 (-24.30%), 기간 끝까지 고점을 회복하지 못함')
    expect(prompt).toContain(
      '- QQQ: CAGR 18.00%, MDD -35.00%, 연간 변동성 20.00%, 총 수익률 910.00%, 소르티노 1.23, 칼마 계산 불가(하락 없음)',
    )
  })

  it('소르티노·칼마를 소수 둘째 자리로 넣는다', () => {
    expect(prompt).toContain('소르티노 비율(CAGR ÷ 하락 변동성, 무위험 수익률 0 기준): 1.46')
    expect(prompt).toContain('칼마 비율(CAGR ÷ |MDD|): 0.43')
  })

  it('섹터 비중·주요 보유 종목을 포트폴리오 전체 대비 퍼센트로 넣는다', () => {
    expect(prompt).toContain('- 기술: 18.60%')
    expect(prompt).toContain('- 섹터 자료 없음(채권·현금성 등 BND): 12.50%')
    expect(prompt).toContain('- NVIDIA Corp: 4.28% (VTI, QQQ)')
  })

  it('섹터·보유 종목 자료가 없으면 자료 없음으로 쓴다', () => {
    const empty = buildAnalysisPrompt(portfolio, { ...context, lookThrough: null })
    expect(empty).toContain('[섹터 비중·주요 보유 종목]\n자료 없음')
  })
})

describe('buildFollowupContents', () => {
  it('분석 입력 → 저장 분석 → 앞선 질문·답 → 새 질문 순서로 역할을 번갈아 둔다', () => {
    const contents = buildFollowupContents(
      portfolio,
      context,
      '분석 본문',
      [{ question: '첫 질문', answer: '첫 답', at: '2026-11-18T00:00:00.000Z' }],
      '새 질문',
    )
    expect(contents.map((c) => c.role)).toEqual(['user', 'model', 'user', 'model', 'user'])
    expect(contents[0].parts?.[0].text).toBe(buildAnalysisPrompt(portfolio, context))
    expect(contents.slice(1).map((c) => c.parts?.[0].text)).toEqual([
      '분석 본문',
      '첫 질문',
      '첫 답',
      '새 질문',
    ])
  })
})

it('적립 요약이 있을 때만 성과 지표 뒤에 적립식 블록을 넣는다', () => {
  const contribution = {
    monthly: 500,
    months: 2,
    invested: 11000,
    finalValue: 12100,
    gain: 1100,
    gainRate: 0.1,
    irr: 0.12,
  }
  const prompt = buildAnalysisPrompt(portfolio, { ...context, contribution })
  expect(buildAnalysisPrompt(portfolio, context)).not.toContain('[적립식]')
  expect(prompt).toContain('매달 $500.00 적립(첫 달을 뺀 매달 말, 목표 비중대로 매수, 2회)')
  expect(prompt).toContain('넣은 원금: $11000.00 / 평가 금액: $12100.00 / 원금 대비: +10.00%')
  expect(prompt).toContain('투자자 수익률(IRR, 연): 12.00%')
  expect(prompt.indexOf('[적립식]')).toBeGreaterThan(prompt.indexOf('[성과 지표]'))
  expect(prompt.indexOf('[적립식]')).toBeLessThan(prompt.indexOf('[최대 낙폭 구간]'))
  expect(buildAnalysisPrompt(portfolio, {
    ...context,
    contribution: { ...contribution, irr: null },
  })).toContain('투자자 수익률(IRR, 연): 계산 불가')
})
