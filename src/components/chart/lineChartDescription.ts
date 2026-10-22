import { formatSignedPercent } from '#/lib/utils'

// 누적 수익률(퍼센트 단위) 선 차트의 스크린리더용 요약(chart.accessibility.description).
// Home 벤치마크 차트(buildAriaDescription)와 같은 규칙: 마지막 점 값, 큰 값부터, 계열이 없으면 설정하지 않는다
// Apex의 series 타입이 넓어서 입력은 unknown으로 받고 { name, data: [{ y }] } 형태만 읽는다
const lastValue = (data: unknown) => {
  if (!Array.isArray(data)) return undefined
  for (let i = data.length - 1; i >= 0; i--) {
    const point: unknown = data[i]
    const y =
      typeof point === 'object' && point !== null && 'y' in point ? point.y : undefined
    if (typeof y === 'number' && Number.isFinite(y)) return y
  }
  return undefined
}

export const describeReturnLineChart = (title: string, series: unknown) => {
  if (!Array.isArray(series)) return undefined
  const summary = series
    .filter(
      (item): item is { name: string; data: unknown } =>
        typeof item === 'object' &&
        item !== null &&
        'name' in item &&
        typeof item.name === 'string' &&
        'data' in item,
    )
    .map((item) => ({ name: item.name, value: lastValue(item.data) }))
    .filter((entry): entry is { name: string; value: number } => entry.value !== undefined)
    .sort((a, b) => b.value - a.value)
    .map(({ name, value }) => `${name} ${formatSignedPercent(value)}`)
    .join(', ')

  if (!summary) return undefined
  return `${title} 선 차트. 마지막 시점 기준 ${summary}.`
}
