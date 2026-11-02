import { DIRECTION_TEXT_CLASS, directionOf } from '#/lib/utils'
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

function MetricTile({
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

function PerformanceTiles({ texts }: { texts: PerformanceTexts }) {
  return (
    // 6개(3열×2행). 시작 금액은 최종 금액의 부제(결정 11)
    <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <MetricTile
        name="누적 수익률"
        description="시작 금액 대비 마지막 달까지의 수익률"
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
    </dl>
  )
}

export default PerformanceTiles
