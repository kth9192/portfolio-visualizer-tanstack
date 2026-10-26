import type { MarketTrending } from '#/interface/dto/market'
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
import { TrendingUp } from 'lucide-react'

interface MarketTrendTableProps {
  data: MarketTrending[]
  // 시가총액 순위표의 종목 수. 표 대상이 그 종목들임을 알린다
  universeSize: number
}

// 2년치 가격 데이터가 없어 다른 종목과 같은 기준으로 비교할 수 없는 값
function InsufficientBadge() {
  return (
    <Badge variant="secondary" className="bg-muted text-muted-foreground">
      데이터 부족
    </Badge>
  )
}

function MarketTrendTable({ data, universeSize }: MarketTrendTableProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          <CardTitle className="text-2xl">거래 동향 분석 (2년)</CardTitle>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          현재 시가총액 상위 {universeSize}개 종목의 거래대금 증가율과 수익률
        </p>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-32">티커</TableHead>
                <TableHead className="text-right">거래대금 증가율</TableHead>
                <TableHead className="text-right">총 수익률 (2년간)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...data]
                .sort((a, b) => a.symbol.localeCompare(b.symbol))
                .map((item) => (
                  <TableRow key={item.symbol} className="hover:bg-muted/50 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="relative h-8 w-8 rounded-full overflow-hidden border-2 border-border">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt={item.shortName ?? item.symbol}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-muted" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          {item.symbol}
                          <span className="text-xs text-muted-foreground">{item.shortName}</span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      {item.tradingValueGrowth2Y === null ? (
                        <InsufficientBadge />
                      ) : (
                        <Badge
                          variant={item.tradingValueGrowth2Y > 0 ? 'default' : 'secondary'}
                          className={
                            item.tradingValueGrowth2Y > 0
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-muted text-muted-foreground'
                          }
                        >
                          {item.tradingValueGrowth2Y > 0 ? '+' : ''}
                          {item.tradingValueGrowth2Y.toFixed(2)}%
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      {item.totalReturn2Y === null ? (
                        <InsufficientBadge />
                      ) : (
                        <Badge
                          variant="default"
                          className={
                            item.totalReturn2Y > 0
                              ? 'bg-green-100 text-green-700'
                              : item.totalReturn2Y < 0
                                ? 'bg-red-100 text-red-700'
                                : 'bg-muted text-muted-foreground'
                          }
                        >
                          {item.totalReturn2Y > 0 ? '+' : ''}
                          {item.totalReturn2Y.toFixed(2)}%
                        </Badge>
                      )}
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

export default MarketTrendTable
