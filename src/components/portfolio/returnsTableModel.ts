// 연·월 수익률 표(docs/design/portfolio-analysis.md A-2) 표기 규칙

const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

// 월 칸은 좁은 폭에 13열이 들어가도록 소수 1자리(결정 4). 반올림해 0이면 부호 없음(formatSignedPercent와 같은 규칙)
export function formatMonthReturn(ratio: number): string {
  const abs = oneDecimal.format(Math.abs(ratio * 100))
  if (abs === '0.0') return '0.0%'
  return `${ratio > 0 ? '+' : '-'}${abs}%`
}

// 크기에 따라 3단계 배경. 글자는 text-foreground라 방향은 부호와 배경으로 전한다
export function monthCellClass(ratio: number): string {
  if (formatMonthReturn(ratio) === '0.0%') return ''
  const size = Math.abs(ratio)
  const step = size < 0.02 ? 0 : size < 0.05 ? 1 : 2
  return ratio > 0
    ? ['bg-green-50', 'bg-green-100', 'bg-green-200'][step]
    : ['bg-red-50', 'bg-red-100', 'bg-red-200'][step]
}
