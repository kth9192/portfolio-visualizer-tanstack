import { formatWeightPercent } from '#/components/home/portfolioPresetsModel'
import SectionTitle from '#/components/sectionTitle'
import { Button } from '#/components/ui/button'
import { lookThrough } from '#/lib/finance/analysis'
import useEtfComposition from '#/lib/hooks/query/useEtfComposition'
import { useMemo } from 'react'
import type { ReactNode } from 'react'

const SKELETON_CLASS =
  'rounded-lg bg-muted animate-pulse motion-reduce:animate-none'

// 막대 길이(가장 큰 섹터 = 100%). Tailwind에 임의 폭 클래스를 만들 수 없어 5% 단위 클래스로 근사한다
const WIDTH_CLASSES = [
  'w-[5%]',
  'w-[10%]',
  'w-[15%]',
  'w-[20%]',
  'w-[25%]',
  'w-[30%]',
  'w-[35%]',
  'w-[40%]',
  'w-[45%]',
  'w-[50%]',
  'w-[55%]',
  'w-[60%]',
  'w-[65%]',
  'w-[70%]',
  'w-[75%]',
  'w-[80%]',
  'w-[85%]',
  'w-[90%]',
  'w-[95%]',
  'w-full',
]
const barWidthClass = (weight: number, max: number) =>
  WIDTH_CLASSES[Math.max(0, Math.min(19, Math.ceil((weight / max) * 20) - 1))]

function WeightBar({
  label,
  weight,
  max,
  muted = false,
}: {
  label: string
  weight: number
  max: number
  muted?: boolean
}) {
  return (
    <li className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
      <span
        className={`break-words ${muted ? 'text-muted-foreground' : 'text-foreground'}`}
      >
        {label}
      </span>
      <span aria-hidden="true" className="h-2 rounded-full bg-muted">
        <span
          className={`block h-full rounded-full ${barWidthClass(weight, max)} ${
            muted ? 'bg-muted-foreground/40' : 'bg-chart-1'
          }`}
        />
      </span>
      <span className="tabular-nums text-muted-foreground">
        {formatWeightPercent(weight)}
      </span>
    </li>
  )
}

// 구성 들여다보기(docs/design/portfolio-analysis.md A-3). ETF 현재 구성 기준.
// ETF 상세는 종목 하나(비중 1)로 같은 카드를 쓰고 제목·설명·빈 문구만 바꾼다
function LookThroughCard({
  assets,
  title = '구성 들여다보기',
  info,
  emptyText = '이 포트폴리오의 ETF에는 구성 자료가 없습니다.',
}: {
  assets: readonly { symbol: string; weight: number }[]
  title?: string
  info?: ReactNode
  emptyText?: string
}) {
  const symbols = useMemo(() => assets.map((asset) => asset.symbol), [assets])
  const { data, isLoading, isError, refetch } = useEtfComposition(symbols)
  const result = useMemo(
    () => (data ? lookThrough([...assets], data.sectors, data.holdings) : null),
    [assets, data],
  )

  const maxSector = Math.max(
    result?.uncovered.weight ?? 0,
    ...(result?.sectors.map((s) => s.weight) ?? [0]),
  )

  return (
    <section className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6">
      <SectionTitle
        title={title}
        info={
          info ?? (
            <>
              <p>
                ETF가 실제로 담고 있는 섹터와 종목을 포트폴리오 비중으로
                합산했습니다.
              </p>
              <p className="text-muted-foreground">
                ETF의 현재 구성 기준이라 백테스트 기간의 구성과 다를 수
                있습니다. 보유 종목은 ETF별 상위 10개만 합산한 근사치라 실제
                비중은 더 클 수 있습니다.
              </p>
            </>
          )
        }
      />

      {isLoading ? (
        <div role="status" className="grid gap-4 md:grid-cols-2">
          <div className={`h-48 ${SKELETON_CLASS}`} />
          <div className={`h-48 ${SKELETON_CLASS}`} />
          <span className="sr-only">구성 자료를 불러오는 중입니다</span>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-lg border border-destructive/20 p-6 text-center"
        >
          <h3 className="text-base font-semibold text-foreground">
            구성 자료를 불러오지 못했습니다
          </h3>
          <p className="text-sm text-muted-foreground">
            잠시 후 다시 시도해 주세요.
          </p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : !result ? (
        <p role="status" className="text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <>
          <div className="@container">
            <div className="grid gap-6 @2xl:grid-cols-2">
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-foreground">
                  섹터 비중
                </h3>
                <ul className="flex flex-col gap-2">
                  {result.sectors.map((row) => (
                    <WeightBar
                      key={row.sector}
                      label={row.sector}
                      weight={row.weight}
                      max={maxSector}
                    />
                  ))}
                  {result.uncovered.weight > 0 && (
                    <WeightBar
                      label={`섹터 자료 없음 (${result.uncovered.symbols.join(', ')})`}
                      weight={result.uncovered.weight}
                      max={maxSector}
                      muted
                    />
                  )}
                </ul>
              </div>
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-foreground">
                  주요 보유 종목
                </h3>
                {result.holdings.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    보유 종목 자료가 없습니다.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {result.holdings.map((row) => (
                      <li
                        key={row.name}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="truncate text-foreground">
                            {row.name}
                          </span>
                          {/* 출처 ETF가 하나뿐이면 모든 줄이 같아 숨긴다 */}
                          {assets.length > 1 &&
                            row.sources.map((source) => (
                              <span
                                key={source}
                                className="rounded-full border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground"
                              >
                                {source}
                              </span>
                            ))}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {formatWeightPercent(row.weight)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default LookThroughCard
