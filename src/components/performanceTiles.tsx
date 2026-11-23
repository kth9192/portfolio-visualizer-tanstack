import { DIRECTION_TEXT_CLASS, directionOf } from '#/lib/utils'
import type { RiskRatios } from '#/lib/finance/metrics'
import { twMerge } from 'tailwind-merge'

// 성과 지표 6타일. 백테스트 결과와 포트폴리오 상세가 같은 이름·순서·설명을 쓴다
// (docs/design/backtesting.md 결정 10·11, docs/design/portfolio.md 결정 1)

// 샤프 비율 표기(두 화면 공통, docs/design/portfolio.md 결정 2)
export const formatSharpe = (value: number) => value.toFixed(2)

// 연간 변동성(비율 0~1)을 퍼센트로
export const formatVolatility = (value: number) => `${(value * 100).toFixed(2)}%`

export interface PerformanceTexts {
  totalReturn: string
  mdd: string
  cagr: string
  finalAmount: string
  initialAmount: string
  volatility: string
  sharpe: string
}

export function MetricTile({
  name,
  description,
  value,
  valueClass = 'text-foreground',
}: {
  name: string
  description: string
  value: string
  valueClass?: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 p-4 bg-muted rounded-lg">
      <dt className="text-sm font-medium text-muted-foreground">{name}</dt>
      <dd className={twMerge('min-w-0 break-words text-lg font-medium', valueClass)}>
        {value}
      </dd>
      <dd className="text-xs text-muted-foreground">{description}</dd>
    </div>
  )
}

const formatRatio = (value: number | null) =>
  value === null ? '—' : formatSharpe(value)

// riskRatios를 주면(포트폴리오 상세) Sortino·Calmar를 더해 8개(4열×2행)로 보인다.
// null은 아직 계산 전이거나 계산할 수 없음(docs/design/portfolio-analysis.md A-1)
function PerformanceTiles({
  texts,
  riskRatios,
  withContribution,
}: {
  texts: PerformanceTexts
  riskRatios?: RiskRatios | null
  withContribution?: boolean
}) {
  const withRatios = riskRatios !== undefined
  return (
    // 6개(3열×2행). 시작 금액은 최종 금액의 부제(결정 11)
    // 8개는 카드 폭으로 나눈다(사이드바가 펼쳐진 768~1024px에서 4열은 좁다). 좁으면 2열×4행, 넓으면 4열×2행
    <dl
      className={`grid grid-cols-2 gap-4 ${withRatios ? '@3xl:grid-cols-4' : 'md:grid-cols-3'}`}
    >
      <MetricTile
        name="누적 수익률"
        description={
          withContribution
            ? '입금 효과를 뺀 마지막 달까지의 수익률'
            : '시작 금액 대비 마지막 달까지의 수익률'
        }
        value={texts.totalReturn}
        valueClass={DIRECTION_TEXT_CLASS[directionOf(texts.totalReturn)]}
      />
      {/* MDD는 손실 신호가 아니라 위험 크기라 방향 색을 쓰지 않는다(결정 10) */}
      <MetricTile
        name="MDD (최대 낙폭)"
        description="고점에서 가장 크게 떨어진 비율"
        value={texts.mdd}
      />
      <MetricTile
        name="CAGR (연평균 성장률)"
        description="복리로 환산한 연평균 수익률"
        value={texts.cagr}
        valueClass={DIRECTION_TEXT_CLASS[directionOf(texts.cagr)]}
      />
      <MetricTile
        name="최종 금액"
        description={`시작 ${texts.initialAmount}`}
        value={texts.finalAmount}
      />
      <MetricTile
        name="변동성 (연간)"
        description="월 수익률의 변동을 연 단위로 환산"
        value={texts.volatility}
      />
      {/* 등급성 지표에는 상승·하락 색을 쓰지 않는다(docs/research.md 스타일 시스템) */}
      <MetricTile
        name="샤프 비율"
        description="CAGR ÷ 변동성 (무위험 수익률 0 기준)"
        value={texts.sharpe}
      />
      {withRatios && (
        <>
          <MetricTile
            name="Sortino 비율"
            description="하락한 달의 흔들림만 위험으로 본 수익률"
            value={formatRatio(riskRatios?.sortino ?? null)}
          />
          <MetricTile
            name="Calmar 비율"
            description="CAGR ÷ 최대 낙폭"
            value={formatRatio(riskRatios?.calmar ?? null)}
          />
        </>
      )}
    </dl>
  )
}

export default PerformanceTiles
