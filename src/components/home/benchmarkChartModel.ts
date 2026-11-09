import { PORTFOLIO_PRESETS } from '#/lib/data/portfolioPreset'
import { BENCHMARK_TICKERS, twColor } from '#/lib/resource'
import type { TwColorKey } from '#/lib/resource'
import { formatSignedPercent } from '#/lib/utils'

// 벤치마크 비교 차트의 계열 스타일·표기 규칙.
// 근거: docs/design-review/h-3/02-designer.md (5·6·8·11·12·13절), 결정 docs/decisions.md 2026-10-20

export type SeriesKind = 'benchmark' | 'portfolio'
export type SwatchShape = 'dashed' | 'dotted' | 'solid'

interface SeriesStyle {
  colorKey: TwColorKey
  // 토큰과 연동할 CSS 변수. 읽지 못하면 colorKey 색을 쓴다
  cssVar?: string
  dashArray: number
  width: number
  hidden: boolean
  swatch: SwatchShape
}

// 색·선 모양은 시리즈 순서가 아니라 키(벤치마크 티커, 프리셋 id)로 정한다.
// 빈 시리즈를 빼도 다른 선의 색이 밀리지 않는다.
export const SERIES_STYLES: Record<string, SeriesStyle> = {
  // 벤치마크는 무채색 점선, 색은 포트폴리오에만 쓴다(2026-11-03 브랜드 톤 팔레트로 바꾸며 사용자 결정.
  // 2026-11-02의 남색·자홍 점선은 새 파랑·보라와 헷갈렸다)
  VTI: { colorKey: 'chart-10', dashArray: 6, width: 2, hidden: false, swatch: 'dashed' },
  QQQ: { colorKey: 'gray-800', dashArray: 2, width: 2, hidden: false, swatch: 'dotted' },
  'three-fund': { colorKey: 'chart-1', dashArray: 0, width: 2, hidden: false, swatch: 'solid' },
  'all-equity': { colorKey: 'chart-2', dashArray: 0, width: 2, hidden: false, swatch: 'solid' },
  'lazy-portfolio': { colorKey: 'chart-4', dashArray: 0, width: 2, hidden: true, swatch: 'solid' },
  'retirement-safe': { colorKey: 'chart-3', dashArray: 0, width: 2, hidden: false, swatch: 'solid' },
  'bond-focused': { colorKey: 'chart-5', dashArray: 0, width: 2, hidden: true, swatch: 'solid' },
  'growth-focused': { colorKey: 'chart-6', dashArray: 0, width: 2, hidden: true, swatch: 'solid' },
}

// 표에 없는 키(프리셋이 새로 생긴 경우)
const FALLBACK_STYLE: SeriesStyle = {
  colorKey: 'gray-500',
  dashArray: 0,
  width: 2,
  hidden: true,
  swatch: 'solid',
}

export const getSeriesStyle = (key: string): SeriesStyle =>
  SERIES_STYLES[key] ?? FALLBACK_STYLE

// SSR에는 document가 없으므로 fallback을 쓴다
export const readCssColor = (name: string, fallback: string): string => {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

export interface ChartSeriesItem {
  key: string
  name: string
  kind: SeriesKind
  color: string
  dashArray: number
  width: number
  hidden: boolean
  swatch: SwatchShape
  data: { x: number; y: number }[]
  // 월(UTC 자정 타임스탬프) → 누적 수익률
  valueByMonth: Map<number, number>
}

export const createSeriesItem = (
  key: string,
  name: string,
  kind: SeriesKind,
  data: { x: number; y: number }[],
): ChartSeriesItem => {
  const style = getSeriesStyle(key)
  const fallbackColor = twColor(style.colorKey)
  return {
    key,
    name,
    kind,
    color: style.cssVar
      ? readCssColor(style.cssVar, fallbackColor)
      : fallbackColor,
    dashArray: style.dashArray,
    width: style.width,
    hidden: style.hidden,
    swatch: style.swatch,
    data,
    valueByMonth: new Map(data.map((point) => [point.x, point.y])),
  }
}

const isBenchmarkName = (name: string) => BENCHMARK_TICKERS.includes(name)

export const getSeriesLabel = (name: string, kind?: SeriesKind) =>
  (kind ? kind === 'benchmark' : isBenchmarkName(name))
    ? `${name} (벤치마크)`
    : name

// Apex legend.formatter. 옵션 참조가 바뀌지 않도록 모듈 최상위 함수로 둔다
export const legendFormatter = (seriesName: string) =>
  getSeriesLabel(seriesName)

// y축 눈금: 정수면 +50% / 0% / -10%, 아니면 소수 1자리
export const formatAxisPercent = (value: number): string => {
  if (!Number.isFinite(value)) return ''
  if (Math.abs(value) < 1e-6) return '0%'
  const rounded = Math.round(value)
  if (Math.abs(value - rounded) < 1e-6) {
    return `${rounded > 0 ? '+' : ''}${rounded}%`
  }
  const fixed = value.toFixed(1)
  if (fixed === '0.0' || fixed === '-0.0') return '0%'
  return `${value > 0 ? '+' : ''}${fixed}%`
}

export const formatUtcMonth = (ms: number) =>
  new Date(ms).toISOString().slice(0, 7)

export const formatPeriod = (startYm: string, endYm: string) =>
  startYm === endYm ? startYm : `${startYm} ~ ${endYm}`

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const lastPoint = (item: ChartSeriesItem) => item.data.at(-1)

// 데이터가 있는 계열의 기간. 없으면 undefined
export const getSeriesPeriod = (series: ChartSeriesItem[]) => {
  const withData = series.filter((item) => item.data.length > 0)
  if (withData.length === 0) return undefined
  const firsts = withData.map((item) => item.data[0].x)
  const lasts = withData.map((item) => item.data[item.data.length - 1].x)
  return formatPeriod(
    formatUtcMonth(Math.min(...firsts)),
    formatUtcMonth(Math.max(...lasts)),
  )
}

// 값 내림차순, 같으면 계열 순서. 값이 없는 항목은 계열 순서대로 맨 아래
const sortByValueDesc = <T extends { value: number | undefined; order: number }>(
  items: T[],
) =>
  [...items].sort((a, b) => {
    if (a.value === undefined && b.value === undefined) return a.order - b.order
    if (a.value === undefined) return 1
    if (b.value === undefined) return -1
    return b.value - a.value || a.order - b.order
  })

export interface TooltipRow {
  label: string
  kind: SeriesKind
  color: string
  swatch: SwatchShape
  value: number | undefined
  valueText: string
}

// 호버한 월(x)과 같은 타임스탬프의 값을 계열마다 찾는다.
// Apex가 넘기는 dataPointIndex는 계열 길이가 다르면 다른 달을 가리키므로 쓰지 않는다
export const buildTooltipRows = (
  monthMs: number,
  series: ChartSeriesItem[],
  collapsedNames: ReadonlySet<string> = new Set(),
): TooltipRow[] =>
  sortByValueDesc(
    series
      .filter((item) => !collapsedNames.has(item.name))
      .map((item, order) => {
        const value = item.valueByMonth.get(monthMs)
        return {
          order,
          label: getSeriesLabel(item.name, item.kind),
          kind: item.kind,
          color: item.color,
          swatch: item.swatch,
          value,
          valueText: formatSignedPercent(value),
        }
      }),
  ).map(({ order: _order, ...row }) => row)

const SWATCH_CLASS: Record<SwatchShape, string> = {
  dashed: 'border-dashed',
  dotted: 'border-dotted',
  solid: 'border-solid',
}

export const buildTooltipHtml = (
  monthMs: number,
  rows: TooltipRow[],
  caption = '누적 수익률 · 각 선의 첫 달 대비',
) => {
  const items = rows
    .map((row) => {
      const name =
        row.kind === 'benchmark'
          ? `<span class="break-words">${escapeHtml(row.label.replace(' (벤치마크)', ''))}</span><span class="shrink-0 text-xs text-muted-foreground">(벤치마크)</span>`
          : `<span class="break-words">${escapeHtml(row.label)}</span>`
      return `<li class="flex items-center justify-between gap-4"><span class="flex min-w-0 items-center gap-2"><span aria-hidden="true" class="w-4 shrink-0 border-t-2 ${SWATCH_CLASS[row.swatch]}" style="border-color:${escapeHtml(row.color)}"></span>${name}</span><span class="shrink-0 text-right font-semibold tabular-nums">${escapeHtml(row.valueText)}</span></li>`
    })
    .join('')

  return `<div class="font-sans min-w-48 max-w-72 rounded-lg border border-border bg-card p-3 text-sm text-foreground"><div class="font-semibold">${formatUtcMonth(monthMs)}</div><div class="mb-2 text-xs text-muted-foreground">${escapeHtml(caption)}</div><ul class="flex flex-col gap-1">${items}</ul></div>`
}

// chart.accessibility.description. 계열이 없으면 설정하지 않는다
export const buildAriaDescription = (series: ChartSeriesItem[]) => {
  const period = getSeriesPeriod(series)
  if (!period) return undefined

  const summary = sortByValueDesc(
    series
      .map((item, order) => ({ item, order, value: lastPoint(item)?.y }))
      .filter((entry) => entry.value !== undefined),
  )
    .map(
      ({ item, value }) =>
        `${getSeriesLabel(item.name, item.kind)} ${formatSignedPercent(value)}`,
    )
    .join(', ')

  return `${period} 월별 누적 수익률 비교 선 차트. 각 선은 첫 달을 0%로 둡니다. 마지막 달 기준 ${summary}. 자세한 값은 표로 보기에서 확인할 수 있습니다.`
}

// 차트 아래 알림. 순서는 N1(빈 계열), N2(포트폴리오 로딩), N3(시작 달 다름)
export const buildNotices = ({
  series,
  missingNames,
  portfoliosLoading,
}: {
  series: ChartSeriesItem[]
  missingNames: string[]
  portfoliosLoading: boolean
}) => {
  const notices: string[] = []

  if (missingNames.length > 0) {
    notices.push(`표시할 데이터가 없는 계열: ${missingNames.join(', ')}`)
  }

  if (portfoliosLoading) {
    notices.push('추천 포트폴리오 데이터를 불러오는 중입니다.')
  }

  const firstMonths = series
    .filter((item) => item.data.length > 0)
    .map((item) => item.data[0].x)
  if (new Set(firstMonths).size > 1) {
    notices.push(
      `계열마다 시작 달이 다릅니다(가장 이른 ${formatUtcMonth(Math.min(...firstMonths))}, 가장 늦은 ${formatUtcMonth(Math.max(...firstMonths))}). 최종 수익률은 같은 기간의 비교가 아닙니다.`,
    )
  }

  return notices
}

export interface TableRowData {
  key: string
  label: string
  kind: SeriesKind
  color: string
  dashArray: number
  startMonth: string
  valueText: string
  // 계열의 마지막 달이 전체 마지막 달과 다를 때 `(YYYY-MM)`
  lastMonthNote?: string
  hasData: boolean
}

export const buildTableRows = (series: ChartSeriesItem[]): TableRowData[] => {
  const lasts = series
    .filter((item) => item.data.length > 0)
    .map((item) => item.data[item.data.length - 1].x)
  const maxLast = lasts.length > 0 ? Math.max(...lasts) : undefined

  return sortByValueDesc(
    series.map((item, order) => ({ item, order, value: lastPoint(item)?.y })),
  ).map(({ item, value }) => {
    const last = lastPoint(item)
    const hasData = value !== undefined
    return {
      key: item.key,
      label: getSeriesLabel(item.name, item.kind),
      kind: item.kind,
      color: item.color,
      dashArray: item.dashArray,
      startMonth: hasData ? formatUtcMonth(item.data[0].x) : '-',
      valueText: hasData ? formatSignedPercent(value) : '데이터 없음',
      lastMonthNote:
        last && maxLast !== undefined && last.x !== maxLast
          ? `(${formatUtcMonth(last.x)})`
          : undefined,
      hasData,
    }
  })
}

// 프리셋 id 목록(스타일 표 검사용)
export const PRESET_IDS = PORTFOLIO_PRESETS.map((preset) => preset.id)
