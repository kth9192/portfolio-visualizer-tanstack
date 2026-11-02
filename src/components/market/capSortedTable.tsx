import type { MarketRanking } from '#/interface/dto/market'
import { Badge } from '#/components/ui/badge'
import { CompanyLogo } from '#/components/market/companyLogo'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  DIRECTION_TEXT_CLASS,
  directionOf,
  formatSignedPercent,
  formatUsd,
  formatUsdCompact,
  formatWithCommas,
} from '#/lib/utils'
import { BarChart3, ChevronDown, ChevronUp, Minus } from 'lucide-react'
import { useId, useMemo } from 'react'
import { twMerge } from 'tailwind-merge'
import { buildPriceChangeMap } from './marketChangeModel'

interface CapSortedTableProps {
  stockRankings: MarketRanking[]
  yesterdayRankings: MarketRanking[]
  // 이전 스냅샷이 없으면 변동 칸을 비운다(보합 표시와 구분)
  hasComparison: boolean
}

function RankChangeBadge({ item }: { item: MarketRanking }) {
  if (item.isNew) {
    return (
      <Badge variant="outline">
        신규<span className="sr-only"> 진입</span>
      </Badge>
    )
  }
  if (item.change === 0) {
    return (
      <Badge variant="secondary" className="bg-muted">
        <Minus aria-hidden="true" className="h-3 w-3" />
        <span className="sr-only">순위 변동 없음</span>
      </Badge>
    )
  }
  const isUp = item.change > 0
  const steps = Math.abs(item.change)
  const Icon = isUp ? ChevronUp : ChevronDown
  return (
    <Badge
      variant="default"
      className={isUp ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
    >
      <Icon aria-hidden="true" className="h-3 w-3 mr-0.5" />
      <span aria-hidden="true">
        {isUp ? '+' : '-'}
        {steps}
      </span>
      <span className="sr-only">
        순위 {steps}계단 {isUp ? '상승' : '하락'}
      </span>
    </Badge>
  )
}

function CapSortedTable({ stockRankings, yesterdayRankings, hasComparison }: CapSortedTableProps) {
  const headingId = useId()
  const priceChanges = useMemo(
    () => buildPriceChangeMap(stockRankings, yesterdayRankings),
    [stockRankings, yesterdayRankings],
  )

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BarChart3 aria-hidden="true" className="h-5 w-5" />
          <CardTitle className="text-2xl">
            <h2 id={headingId}>미국 시장 시가총액 순위</h2>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {/* 화면 폭이 아니라 표가 받은 폭으로 판단한다. 태블릿은 사이드바 때문에 휴대폰 가로보다 좁다 */}
        <div className="@container rounded-md border">
          <Table aria-labelledby={headingId}>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-8">순위</TableHead>
                <TableHead className="whitespace-nowrap">순위 변동</TableHead>
                <TableHead className="@3xl:w-32">티커</TableHead>
                {/* 36rem 미만은 순위·변동·티커·시가총액만, 36rem부터 등락률·현재가, 48rem부터 로고·종목명·거래량 */}
                <TableHead className="hidden @3xl:table-cell">종목명</TableHead>
                <TableHead className="text-right">시가총액</TableHead>
                <TableHead className="hidden @xl:table-cell text-right">등락률</TableHead>
                <TableHead className="hidden @xl:table-cell text-right">현재가</TableHead>
                <TableHead className="hidden @3xl:table-cell text-right">거래량</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...stockRankings]
                .sort((a, b) => a.rank - b.rank)
                .map((item, index) => {
                  const change = priceChanges.get(item.symbol)
                  const changeText = formatSignedPercent(change)
                  return (
                    <TableRow
                      key={item.id}
                      className={twMerge(
                        'hover:bg-muted/50 transition-colors',
                        index === 19 ? 'border-dashed border-b-red-500' : '',
                      )}
                    >
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="w-8 h-8 flex items-center justify-center font-bold"
                        >
                          {item.rank}
                        </Badge>
                      </TableCell>

                      <TableCell>{hasComparison && <RankChangeBadge item={item} />}</TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          {/* 좁으면 시가총액 열이 들어갈 자리를 위해 로고를 뺀다 */}
                          <CompanyLogo
                            symbol={item.symbol}
                            name={item.shortName}
                            logoUrl={item.logoUrl}
                            className="hidden @3xl:block"
                          />
                          <div className="flex min-w-0 flex-col items-start gap-0.5">
                            <Badge variant="outline" className="font-mono font-semibold">
                              {item.symbol}
                            </Badge>
                            <span
                              title={item.shortName}
                              className="max-w-20 @xl:max-w-40 truncate text-xs text-muted-foreground @3xl:hidden"
                            >
                              {item.shortName}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="hidden @3xl:table-cell font-medium">{item.shortName}</TableCell>

                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatUsdCompact(item.marketCap)}
                      </TableCell>

                      <TableCell
                        className={twMerge(
                          'hidden @xl:table-cell text-right font-medium tabular-nums',
                          DIRECTION_TEXT_CLASS[directionOf(changeText)],
                        )}
                      >
                        {changeText}
                      </TableCell>

                      <TableCell className="hidden @xl:table-cell text-right font-semibold tabular-nums">
                        {formatUsd(item.regularMarketPrice)}
                      </TableCell>

                      <TableCell className="hidden @3xl:table-cell text-right font-mono text-sm tabular-nums">
                        {formatWithCommas(item.regularMarketVolume)}
                      </TableCell>
                    </TableRow>
                  )
                })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export default CapSortedTable
