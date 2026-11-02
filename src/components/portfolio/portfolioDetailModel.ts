import { formatSharpe, formatVolatility } from '#/components/performanceTiles'
import { formatSignedPercent } from '#/lib/utils'

// 상세 페이지의 저장 지표 표기.
// 단위: cagr·mdd는 비율(0~1)이라 ×100 해서 퍼센트로 보인다. sharpRatio는 배수(소수 둘째 자리, 백테스트와 같음).
// 2026-10-22 이전에 저장한 포트폴리오는 cagr·mdd·volatility·sharpRatio가 모두 0으로 저장돼 있어
// 0%로 보이지 않게 '-'로 표시한다(docs/done.md 「lib 정리·데이터 결함 수정」)
export const savedMetricsDisplay = (metrics: {
  cagr?: number | null
  mdd?: number | null
  volatility?: number | null
  sharpRatio?: number | null
}) => {
  const values = [
    metrics.cagr,
    metrics.mdd,
    metrics.volatility,
    metrics.sharpRatio,
  ]
  const notComputed = values.every((v) => !v)
  const finite = (v: number | null | undefined): v is number =>
    typeof v === 'number' && Number.isFinite(v)

  if (notComputed) {
    return {
      notComputed: true,
      cagrText: '-',
      mddText: '-',
      volatilityText: '-',
      sharpeText: '-',
    }
  }

  return {
    notComputed: false,
    cagrText: finite(metrics.cagr) ? formatSignedPercent(metrics.cagr * 100) : '-',
    mddText: finite(metrics.mdd) ? formatSignedPercent(metrics.mdd * 100) : '-',
    volatilityText: finite(metrics.volatility) ? formatVolatility(metrics.volatility) : '-',
    sharpeText: finite(metrics.sharpRatio) ? formatSharpe(metrics.sharpRatio) : '-',
  }
}
