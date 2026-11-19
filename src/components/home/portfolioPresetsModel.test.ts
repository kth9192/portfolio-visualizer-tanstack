import { describe, expect, it } from 'vitest'
import { RiskType } from '#/interface/enum/riskType'
import { MAX_PORTFOLIO_ASSETS } from '#/interface/schema/portfolio'
import { PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import { readFileSync } from 'node:fs'
import { PIE_COLOR_KEYS } from '#/components/backtesting/portfolioBuilderModel'
import { twColor } from '#/lib/resource'
import {
  ASSET_BAR_FILL_CLASS,
  ASSET_SWATCH_CLASS,
  buildWeightBar,
  formatWeightPercent,
  presetLinkLabel,
  riskDisplay,
  sortByRiskAsc,
  sortByWeightDesc,
} from './portfolioPresetsModel'

// 입출력 예시는 docs/design-review/h-5/02-designer.md 9절과 같다.

describe('formatWeightPercent (9.1)', () => {
  it.each([
    ['W1', 0.6, '60%'],
    ['W2', 0.3, '30%'],
    ['W3', 0.1, '10%'],
    ['W4', 0.25, '25%'],
    ['W5', 0.15, '15%'],
    ['W6', 1, '100%'],
    ['W7', 0.125, '12.5%'],
    ['W8', 0.3333, '33.3%'],
    ['W9', 0.07, '7%'],
    ['W10', 0.29, '29%'],
    ['W11', 0, '0%'],
    ['W11b', -0, '0%'],
    ['W12', 0.0004, '0%'],
    ['W13', -0.1, '-'],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatWeightPercent(input)).toBe(expected)
  })

  it('W14: 값이 없거나 유한하지 않으면 -', () => {
    expect(formatWeightPercent(NaN)).toBe('-')
    expect(formatWeightPercent(Infinity)).toBe('-')
    expect(formatWeightPercent(undefined)).toBe('-')
    expect(formatWeightPercent(null)).toBe('-')
  })
})

describe('riskDisplay (9.2)', () => {
  it.each([
    ['R1', RiskType.VERY_LOW, 1, '매우 안전'],
    ['R2', RiskType.LOW, 2, '안전'],
    ['R3', RiskType.MEDIUM, 3, '보통'],
    ['R4', RiskType.HIGH, 4, '위험'],
    ['R5', RiskType.VERY_HIGH, 5, '매우 위험'],
  ])('%s: %s', (_, riskType, level, label) => {
    expect(riskDisplay(riskType)).toEqual({
      level,
      label,
      ariaLabel: `위험도 5단계 중 ${level}단계, ${label}`,
    })
  })

  it('R6: 5단계의 level과 ariaLabel이 모두 다르다', () => {
    const all = Object.values(RiskType).map(riskDisplay)
    expect(new Set(all.map((risk) => risk.level))).toEqual(new Set([1, 2, 3, 4, 5]))
    expect(new Set(all.map((risk) => risk.ariaLabel)).size).toBe(5)
  })
})

describe('presetLinkLabel (9.3)', () => {
  it.each([
    ['L1', '3펀드 포트폴리오', '3펀드 포트폴리오 백테스트 시작'],
    ['L2', '100% 주식형', '100% 주식형 백테스트 시작'],
  ])('%s: %s', (_, name, expected) => {
    expect(presetLinkLabel(name)).toBe(expected)
  })

  it('L3: 프리셋마다 링크 이름이 다르다', () => {
    const labels = PORTFOLIO_PRESETS.map((preset) => presetLinkLabel(preset.name))
    expect(new Set(labels).size).toBe(PORTFOLIO_PRESETS.length)
  })
})

describe('데이터 방어 (9.4)', () => {
  it('D1: 프리셋마다 비중 합이 1', () => {
    for (const preset of PORTFOLIO_PRESETS) {
      const sum = preset.assets.reduce((acc, asset) => acc + asset.weight, 0)
      expect(Math.abs(sum - 1), preset.name).toBeLessThan(1e-9)
    }
  })

  it('D2: 프리셋 id가 중복되지 않는다', () => {
    const ids = PORTFOLIO_PRESETS.map((preset) => preset.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('D3: 모든 프리셋 위험도가 1~5단계로 변환된다', () => {
    for (const preset of PORTFOLIO_PRESETS) {
      const { level } = riskDisplay(preset.riskType)
      expect(level, preset.name).toBeGreaterThanOrEqual(1)
      expect(level, preset.name).toBeLessThanOrEqual(5)
    }
  })

  it('D4: 프리셋 안에 같은 종목이 두 번 나오지 않는다', () => {
    for (const preset of PORTFOLIO_PRESETS) {
      const symbols = preset.assets.map((asset) => asset.symbol)
      expect(new Set(symbols).size, preset.name).toBe(preset.assets.length)
    }
  })

  it('D5: 비중은 0 초과 1 이하이고 종목 수는 MAX_PORTFOLIO_ASSETS 이하다', () => {
    for (const preset of PORTFOLIO_PRESETS) {
      for (const asset of preset.assets) {
        expect(asset.weight, `${preset.name} ${asset.symbol}`).toBeGreaterThan(0)
        expect(asset.weight, `${preset.name} ${asset.symbol}`).toBeLessThanOrEqual(1)
      }
      expect(preset.assets.length, preset.name).toBeLessThanOrEqual(MAX_PORTFOLIO_ASSETS)
    }
  })
})

describe('정렬', () => {
  it('S1 비중 내림차순, 같은 비중은 원래 순서', () => {
    const assets = [
      { symbol: 'BND', weight: 0.1 },
      { symbol: 'VTI', weight: 0.6 },
      { symbol: 'VXUS', weight: 0.3 },
      { symbol: 'TLT', weight: 0.3 },
    ]
    expect(sortByWeightDesc(assets).map((a) => a.symbol)).toEqual(['VTI', 'VXUS', 'TLT', 'BND'])
    expect(assets[0].symbol).toBe('BND')
  })

  it('S2 위험도 오름차순, 같은 위험도는 원래 순서', () => {
    const presets = [
      { id: 'a', riskType: RiskType.MEDIUM },
      { id: 'b', riskType: RiskType.VERY_HIGH },
      { id: 'c', riskType: RiskType.VERY_LOW },
      { id: 'd', riskType: RiskType.MEDIUM },
    ]
    expect(sortByRiskAsc(presets).map((p) => p.id)).toEqual(['c', 'a', 'd', 'b'])
  })
})

describe('구성 비중 막대', () => {
  it('비중대로 나누고 틈을 빼면 100을 채운다', () => {
    const bar = buildWeightBar([
      { symbol: 'VTI', weight: 0.6 },
      { symbol: 'VXUS', weight: 0.3 },
      { symbol: 'BND', weight: 0.1 },
    ])
    expect(bar.map((s) => s.colorIndex)).toEqual([0, 1, 2])
    expect(bar[0].width / bar[2].width).toBeCloseTo(6)
    const last = bar[bar.length - 1]
    expect(last.x + last.width).toBeCloseTo(100)
  })

  it('비중 합이 0이면 막대를 그리지 않는다', () => {
    expect(buildWeightBar([{ symbol: 'VTI', weight: 0 }])).toEqual([])
  })

  it('프리셋 데이터는 비중 큰 순이라 파이 색 순서와 칩 색 순서가 같다', () => {
    for (const preset of PORTFOLIO_PRESETS) {
      expect(sortByWeightDesc(preset.assets).map((a) => a.symbol), preset.id).toEqual(
        preset.assets.map((a) => a.symbol),
      )
    }
  })

  it('색 클래스는 파이 색과 같은 순서이고 CSS 토큰 값이 resource.ts와 같다', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    PIE_COLOR_KEYS.forEach((key, index) => {
      expect(ASSET_SWATCH_CLASS[index]).toBe(`bg-${key}`)
      expect(ASSET_BAR_FILL_CLASS[index]).toBe(`fill-${key}`)
      expect(css).toContain(`--${key}: ${twColor(key)};`)
    })
  })
})
