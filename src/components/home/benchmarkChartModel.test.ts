import { describe, expect, it } from 'vitest'
import { BENCHMARK_TICKERS, twColor } from '#/lib/resource'
import {
  PRESET_IDS,
  SERIES_STYLES,
  buildAriaDescription,
  buildNotices,
  buildTableRows,
  buildTooltipHtml,
  buildTooltipRows,
  createSeriesItem,
  formatAxisPercent,
  formatPeriod,
  formatUtcMonth,
} from './benchmarkChartModel'
import type { SeriesKind } from './benchmarkChartModel'

// 입출력 예시는 docs/design-review/h-3/02-designer.md 13절과 같다(13.6 최대 낙폭은 제외 결정).

const month = (ym: string) => new Date(`${ym}-01`).getTime()

// 시작~끝 달을 채우고 마지막 값을 last로 둔다
const monthlyData = (start: string, end: string, last: number) => {
  const points: { x: number; y: number }[] = []
  const cursor = new Date(`${start}-01T00:00:00Z`)
  const endMs = month(end)
  while (cursor.getTime() <= endMs) {
    points.push({ x: cursor.getTime(), y: 0 })
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
  points[points.length - 1].y = last
  return points
}

const item = (
  key: string,
  name: string,
  kind: SeriesKind,
  data: { x: number; y: number }[],
) => createSeriesItem(key, name, kind, data)

describe('formatAxisPercent (13.1)', () => {
  it.each([
    ['A1', 0, '0%'],
    ['A2', 50, '+50%'],
    ['A3', -10, '-10%'],
    ['A4', 100, '+100%'],
    ['A5', 2.5, '+2.5%'],
    ['A6', -0.5, '-0.5%'],
    ['A7', 0.04, '0%'],
    ['A8', -0.04, '0%'],
    ['A9', 12.0000001, '+12%'],
    ['A10', NaN, ''],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatAxisPercent(input)).toBe(expected)
  })
})

describe('월 문자열·기간 (13.2)', () => {
  it.each([
    ['M1', 1735689600000, '2025-01'],
    ['M2', 1696118400000, '2023-10'],
    ['M3', 1790812800000, '2026-10'],
  ])('%s: %d → %s', (_, input, expected) => {
    expect(formatUtcMonth(input)).toBe(expected)
  })

  it('M4·M5', () => {
    expect(formatPeriod('2023-10', '2026-10')).toBe('2023-10 ~ 2026-10')
    expect(formatPeriod('2026-10', '2026-10')).toBe('2026-10')
  })
})

describe('툴팁 행 (13.3)', () => {
  const target = month('2025-06')
  const point = (y: number) => [{ x: target, y }]
  const series = [
    item('VTI', 'VTI', 'benchmark', point(40)),
    item('QQQ', 'QQQ', 'benchmark', [{ x: month('2025-07'), y: 1 }]),
    item('three-fund', '3펀드 포트폴리오', 'portfolio', point(38.5)),
    item('all-equity', '100% 주식형', 'portfolio', point(71.234)),
    item('retirement-safe', '은퇴자 안전형', 'portfolio', point(-0.004)),
    item('bond-focused', '채권 중심형', 'portfolio', point(-3.456)),
  ]

  it('T1·T2: 값 내림차순, 값 없는 행은 맨 아래', () => {
    const rows = buildTooltipRows(target, series)
    expect(rows.map((row) => `${row.label} ${row.valueText}`)).toEqual([
      '100% 주식형 +71.23%',
      'VTI (벤치마크) +40.00%',
      '3펀드 포트폴리오 +38.50%',
      '은퇴자 안전형 0.00%',
      '채권 중심형 -3.46%',
      'QQQ (벤치마크) -',
    ])
  })

  it('T3: 숨긴 계열은 빠지고 순서는 유지', () => {
    const rows = buildTooltipRows(target, series, new Set(['3펀드 포트폴리오']))
    expect(rows.map((row) => row.label)).toEqual([
      '100% 주식형',
      'VTI (벤치마크)',
      '은퇴자 안전형',
      '채권 중심형',
      'QQQ (벤치마크)',
    ])
  })

  it('T4: 시작 전 달에는 다른 달 값을 끌어오지 않는다', () => {
    const vti = item('VTI', 'VTI', 'benchmark', monthlyData('2025-01', '2026-10', 40))
    const rows = buildTooltipRows(month('2024-03'), [vti])
    expect(rows[0].valueText).toBe('-')
  })

  it('T5: HTML', () => {
    const html = buildTooltipHtml(target, buildTooltipRows(target, series))
    expect(html).toContain('rounded-lg')
    expect(html).not.toContain('rounded-xl')
    expect(html).toContain('text-foreground')
    expect(html).not.toContain('style="color')
    expect(html).toContain('2025-06')
    expect(html.match(/\(벤치마크\)/g)).toHaveLength(2)
    expect(html).toContain('border-dashed')
    expect(html).toContain('border-dotted')
    expect(html).toContain('border-solid')
  })
})

describe('접근성 요약 (13.4)', () => {
  it('D1', () => {
    const series = [
      item('all-equity', '100% 주식형', 'portfolio', monthlyData('2023-10', '2026-10', 71.234)),
      item('VTI', 'VTI', 'benchmark', monthlyData('2025-01', '2026-10', 40)),
    ]
    expect(buildAriaDescription(series)).toBe(
      '2023-10 ~ 2026-10 월별 누적 수익률 비교 선 차트. 각 선은 첫 달을 0%로 둡니다. 마지막 달 기준 100% 주식형 +71.23%, VTI (벤치마크) +40.00%. 자세한 값은 표로 보기에서 확인할 수 있습니다.',
    )
  })

  it('D2: 계열 0개면 undefined', () => {
    expect(buildAriaDescription([])).toBeUndefined()
  })

  it('D3: 값이 같으면 계열 순서', () => {
    const series = [
      item('three-fund', 'A', 'portfolio', monthlyData('2026-09', '2026-10', 0)),
      item('all-equity', 'B', 'portfolio', monthlyData('2026-09', '2026-10', 0)),
    ]
    expect(buildAriaDescription(series)).toContain('마지막 달 기준 A 0.00%, B 0.00%.')
  })
})

describe('알림 (13.3b)', () => {
  it('N-1: 시작 달이 다르면 알림', () => {
    const series = [
      item('VTI', 'VTI', 'benchmark', monthlyData('2025-01', '2026-10', 1)),
      item('QQQ', 'QQQ', 'benchmark', monthlyData('2025-01', '2026-10', 1)),
      item('three-fund', '3펀드 포트폴리오', 'portfolio', monthlyData('2023-10', '2026-10', 1)),
    ]
    expect(buildNotices({ series, missingNames: [], portfoliosPending: false })).toEqual([
      '계열마다 시작 달이 다릅니다(가장 이른 2023-10, 가장 늦은 2025-01). 최종 수익률은 같은 기간의 비교가 아닙니다.',
    ])
  })

  it('N-2: 시작 달이 같으면 알림 없음', () => {
    const series = [
      item('VTI', 'VTI', 'benchmark', monthlyData('2023-10', '2026-10', 1)),
      item('three-fund', '3펀드 포트폴리오', 'portfolio', monthlyData('2023-10', '2026-10', 1)),
    ]
    expect(buildNotices({ series, missingNames: [], portfoliosPending: false })).toEqual([])
  })

  it('N-3: 포트폴리오 준비 안 됨', () => {
    expect(buildNotices({ series: [], missingNames: [], portfoliosPending: true })).toEqual([
      '추천 포트폴리오 데이터를 불러오는 중이거나 불러오지 못했습니다. 지금은 벤치마크만 표시합니다.',
    ])
  })

  it('N-4·N-5: 빈 계열 나열', () => {
    expect(
      buildNotices({ series: [], missingNames: ['게으른 포트폴리오'], portfoliosPending: false }),
    ).toEqual(['표시할 데이터가 없는 계열: 게으른 포트폴리오'])
    expect(
      buildNotices({ series: [], missingNames: ['VTI', 'QQQ'], portfoliosPending: false }),
    ).toEqual(['표시할 데이터가 없는 계열: VTI, QQQ'])
  })
})

describe('표 행 (13.5)', () => {
  it('R1', () => {
    const series = [
      item('VTI', 'VTI', 'benchmark', monthlyData('2025-01', '2026-10', 40)),
      item('three-fund', '3펀드 포트폴리오', 'portfolio', monthlyData('2023-10', '2026-09', 38.5)),
      item('all-equity', '100% 주식형', 'portfolio', monthlyData('2023-10', '2026-10', 71.234)),
      item('lazy-portfolio', '게으른 포트폴리오', 'portfolio', []),
    ]
    expect(
      buildTableRows(series).map((row) =>
        [row.label, row.startMonth, [row.valueText, row.lastMonthNote].filter(Boolean).join(' ')].join(' | '),
      ),
    ).toEqual([
      '100% 주식형 | 2023-10 | +71.23%',
      'VTI (벤치마크) | 2025-01 | +40.00%',
      '3펀드 포트폴리오 | 2023-10 | +38.50% (2026-09)',
      '게으른 포트폴리오 | - | 데이터 없음',
    ])
  })
})

describe('스타일 표 불변식 (13.7)', () => {
  it('S1: 모든 프리셋 id와 벤치마크 티커가 표에 있다', () => {
    for (const key of [...PRESET_IDS, ...BENCHMARK_TICKERS]) {
      expect(SERIES_STYLES[key], key).toBeDefined()
    }
  })

  it('S2: 모든 색 키가 twColor에 있다', () => {
    for (const [key, style] of Object.entries(SERIES_STYLES)) {
      expect(twColor(style.colorKey), key).not.toBe('#000000')
    }
  })

  it('S3: 색 또는 선 모양이 쌍마다 다르다', () => {
    const styles = Object.values(SERIES_STYLES)
    for (let i = 0; i < styles.length; i++) {
      for (let j = i + 1; j < styles.length; j++) {
        const a = styles[i]
        const b = styles[j]
        expect(
          a.colorKey !== b.colorKey || a.cssVar !== b.cssVar || a.dashArray !== b.dashArray,
        ).toBe(true)
      }
    }
  })

  it('S4: red/green 계열 키가 없다', () => {
    for (const style of Object.values(SERIES_STYLES)) {
      expect(style.colorKey).not.toMatch(/^(red|green)-/)
    }
  })
})
