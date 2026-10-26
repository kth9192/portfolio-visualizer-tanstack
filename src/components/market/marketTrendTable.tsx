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
}

// 기간만큼의 가격 데이터가 없어 다른 종목과 같은 기준으로 비교할 수 없는 값
function InsufficientBadge() {
  return (
    <Badge variant="secondary" className="bg-muted text-muted-foreground">
      데이터 부족
    </Badge>
  )
}

const formatPercent = (value: number) =>
  `${value > 0 ? '+' : ''}${value.toFixed(2)}%`

// 거래 활발도는 방향(상승·하락)이 아니므로 증가만 파란색으로 강조한다
function TurnoverBadge({ value }: { value: number | null }) {
  if (value === null) return <InsufficientBadge />
  return (
    <Badge
      variant={value > 0 ? 'default' : 'secondary'}
      className={
        value > 0 ? 'bg-blue-100 text-blue-700' : 'bg-muted text-muted-foreground'
      }
    >
      {formatPercent(value)}
    </Badge>
  )
}

function ReturnBadge({ value }: { value: number | null }) {
  if (value === null) return <InsufficientBadge />
  return (
    <Badge
      variant="default"
      className={
        value > 0
          ? 'bg-green-100 text-green-700'
          : value < 0
            ? 'bg-red-100 text-red-700'
            : 'bg-muted text-muted-foreground'
      }
    >
      {formatPercent(value)}
    </Badge>
  )
}

function MarketTrendTable({ data }: MarketTrendTableProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          <CardTitle className="text-2xl">거래 동향</CardTitle>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          현재 시가총액 상위 {data.length}개 종목의 지금까지 거래·가격 흐름을
          요약한 참고 지표입니다.
        </p>
        <p className="text-xs text-muted-foreground">
          회전율 변화는 최근 3개월 평균 회전율을 1년 평균과 비교한 값이고,
          모멘텀은 최근 1개월을 뺀 12개월 수익률입니다.
        </p>
      </CardHeader>
      <CardContent>
        <div className="@container rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {/* 티커 열은 가로로 스크롤해도 왼쪽에 고정한다. 셀 배경이 불투명해야
                    뒤로 지나가는 숫자가 비치지 않아서, 행 배경색은 안쪽 div에 다시 칠한다 */}
                <TableHead className="sticky left-0 z-10 w-32 bg-card p-0 border-r border-border @xl:border-r-0">
                  <div className="flex h-10 items-center bg-muted/50 px-2">티커</div>
                </TableHead>
                <TableHead className="text-right">회전율 변화</TableHead>
                <TableHead className="text-right">모멘텀 (12-1개월)</TableHead>
                <TableHead className="text-right">총 수익률 (2년)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...data]
                .sort((a, b) => a.symbol.localeCompare(b.symbol))
                .map((item) => (
                  <TableRow key={item.symbol} className="group hover:bg-muted/50 transition-colors">
                    <TableCell className="sticky left-0 z-10 bg-card p-0 border-r border-border @xl:border-r-0">
                      <div className="flex items-center gap-2 p-2 transition-colors group-hover:bg-muted/50">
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
                        <div className="flex min-w-0 flex-col">
                          {item.symbol}
                          <span className="max-w-24 truncate text-xs text-muted-foreground @xl:max-w-none">
                            {item.shortName}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <TurnoverBadge value={item.turnoverChange} />
                    </TableCell>

                    <TableCell className="text-right">
                      <ReturnBadge value={item.momentum} />
                    </TableCell>

                    <TableCell className="text-right">
                      <ReturnBadge value={item.totalReturn2Y} />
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
