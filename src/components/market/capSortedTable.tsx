import type { MarketRanking } from '#/interface/dto/market'
import { Badge } from '#/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { formatUsdCompact, formatWithCommas } from '#/lib/utils'
import { BarChart3, DollarSign, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

interface CapSortedTableProps {
  stockRankings: MarketRanking[]
  // 이전 스냅샷이 없으면 변동 칸을 비운다(보합 표시와 구분)
  hasComparison: boolean
}

function CapSortedTable({ stockRankings, hasComparison }: CapSortedTableProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          <CardTitle className="text-2xl">미국 시장 시가총액 순위</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-8">순위</TableHead>
                <TableHead className="w-16"></TableHead>
                <TableHead className="w-32">티커</TableHead>
                <TableHead>종목명</TableHead>
                <TableHead className="text-right">시가총액</TableHead>
                <TableHead className="text-right">현재가</TableHead>
                <TableHead className="text-right">거래량</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...stockRankings]
                .sort((a, b) => a.rank - b.rank)
                .map((item, index) => (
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

                    <TableCell className="text-right">
                      {!hasComparison ? null : item.change > 0 ? (
                        <Badge variant="default" className="bg-green-100 text-green-700 hover:bg-green-200">
                          <TrendingUp className="h-3 w-3 mr-1" />+{item.change}
                        </Badge>
                      ) : item.change < 0 ? (
                        <Badge variant="default" className="bg-red-100 text-red-700 hover:bg-red-200">
                          <TrendingDown className="h-3 w-3 mr-1" />
                          {item.change}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-muted">
                          <Minus className="h-3 w-3" />
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="relative h-8 w-8 rounded-full overflow-hidden border border-border">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt={item.shortName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-muted" />
                          )}
                        </div>
                        <Badge variant="outline" className="font-mono font-semibold">
                          {item.symbol}
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell className="font-medium">{item.shortName}</TableCell>

                    <TableCell className="text-right font-semibold">
                      {formatUsdCompact(item.marketCap)}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1 font-semibold">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        {/* 금액 표기 규칙(en-US, 소수 둘째 자리)과 맞춘다. $는 아이콘이 대신한다 */}
                        {item.regularMarketPrice.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </TableCell>

                    <TableCell className="text-right font-mono text-sm">
                      {formatWithCommas(item.regularMarketVolume)}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export default CapSortedTable
