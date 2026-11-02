import type { MarketTrending } from '#/interface/dto/market'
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
import { directionOf, formatSignedPercent } from '#/lib/utils'
import { TrendingUp } from 'lucide-react'
import { useId } from 'react'

interface MarketTrendTableProps {
  data: MarketTrending[]
  // 시가총액 순위 순서(위 순위표와 같게). 순위를 못 불러오면 티커 알파벳순
  symbolOrder?: string[]
}

// 기간만큼의 가격 데이터가 없어 다른 종목과 같은 기준으로 비교할 수 없는 값
function InsufficientBadge() {
  return (
    <Badge variant="secondary" className="bg-muted text-muted-foreground">
      데이터 부족
    </Badge>
  )
}

// 거래 활발도는 방향(상승·하락)이 아니므로 증가만 파란색으로 강조한다
function TurnoverBadge({ value }: { value: number | null }) {
  if (value === null) return <InsufficientBadge />
  const text = formatSignedPercent(value)
  const isUp = directionOf(text) === 'up'
  return (
    <Badge
      variant={isUp ? 'default' : 'secondary'}
      className={`tabular-nums ${isUp ? 'bg-blue-100 text-blue-700' : 'bg-muted text-muted-foreground'}`}
    >
      {text}
    </Badge>
  )
}

const RETURN_BADGE_CLASS = {
  up: 'bg-green-100 text-green-700',
  down: 'bg-red-100 text-red-700',
  flat: 'bg-muted text-muted-foreground',
}

function ReturnBadge({ value }: { value: number | null }) {
  if (value === null) return <InsufficientBadge />
  const text = formatSignedPercent(value)
  return (
    <Badge variant="default" className={`tabular-nums ${RETURN_BADGE_CLASS[directionOf(text)]}`}>
      {text}
    </Badge>
  )
}

const sortByOrder = (data: MarketTrending[], symbolOrder?: string[]) => {
  const position = new Map(symbolOrder?.map((symbol, index) => [symbol, index]))
  return [...data].sort((a, b) => {
    const diff =
      (position.get(a.symbol) ?? Number.MAX_SAFE_INTEGER) -
      (position.get(b.symbol) ?? Number.MAX_SAFE_INTEGER)
    return diff !== 0 ? diff : a.symbol.localeCompare(b.symbol)
  })
}

function MarketTrendTable({ data, symbolOrder }: MarketTrendTableProps) {
  const headingId = useId()

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp aria-hidden="true" className="h-5 w-5" />
          <CardTitle className="text-2xl">
            <h2 id={headingId}>거래 동향</h2>
          </CardTitle>
        </div>
        <p className="text-sm text-muted-foreground">
          현재 시가총액 상위 {data.length}개 종목의 거래·가격 지표입니다. 투자 판단의
          참고용입니다.
        </p>
        <dl className="grid gap-1 text-sm text-muted-foreground">
          <div>
            <dt className="inline font-medium text-foreground">회전율 변화: </dt>
            <dd className="inline">
              최근 3개월 평균 회전율을 1년 평균과 비교한 변화율. +이면 거래가 이전보다
              활발해졌다는 뜻입니다.
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-foreground">모멘텀 (12-1개월): </dt>
            <dd className="inline">최근 1개월을 뺀 12개월 수익률.</dd>
          </div>
          <div>
            <dt className="inline font-medium text-foreground">총 수익률 (2년): </dt>
            <dd className="inline">수정 종가(배당·분할 반영) 기준 2년 수익률.</dd>
          </div>
        </dl>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="@container flex flex-col gap-2">
          <p className="text-xs text-muted-foreground @xl:hidden">
            표를 옆으로 밀면 모멘텀·수익률을 볼 수 있습니다.
          </p>
          <div className="rounded-md border">
            <Table
              aria-labelledby={headingId}
              containerProps={{
                role: 'region',
                tabIndex: 0,
                'aria-label': '거래 동향 표',
                className:
                  'rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring',
              }}
            >
              <TableHeader>
                <TableRow className="bg-muted/50">
                  {/* 티커 열은 가로로 스크롤해도 왼쪽에 고정한다. 셀 배경이 불투명해야
                      뒤로 지나가는 숫자가 비치지 않아서, 행 배경색은 안쪽 div에 다시 칠한다 */}
                  <TableHead className="sticky left-0 z-10 @xl:w-32 bg-card p-0 border-r border-border @xl:border-r-0">
                    <div className="flex h-10 items-center bg-muted/50 px-2">티커</div>
                  </TableHead>
                  <TableHead className="text-right whitespace-normal leading-tight">
                    회전율 변화
                  </TableHead>
                  <TableHead className="text-right whitespace-normal leading-tight">
                    모멘텀 (12-1개월)
                  </TableHead>
                  <TableHead className="text-right whitespace-normal leading-tight">
                    총 수익률 (2년)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortByOrder(data, symbolOrder).map((item) => {
                  const allMissing =
                    item.turnoverChange === null &&
                    item.momentum === null &&
                    item.totalReturn2Y === null
                  return (
                    <TableRow key={item.symbol} className="group hover:bg-muted/50 transition-colors">
                      <TableCell className="sticky left-0 z-10 bg-card p-0 border-r border-border @xl:border-r-0">
                        <div className="flex items-center gap-2 p-2 transition-colors group-hover:bg-muted/50">
                          <CompanyLogo
                            symbol={item.symbol}
                            name={item.shortName ?? undefined}
                            logoUrl={item.logoUrl}
                          />
                          <div className="flex min-w-0 flex-col">
                            {item.symbol}
                            {/* 좁으면 숫자 열 자리를 위해 종목명을 뺀다 */}
                            <span className="hidden truncate text-xs text-muted-foreground @xl:block">
                              {item.shortName}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      {allMissing ? (
                        <TableCell colSpan={3} className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <span className="text-xs text-muted-foreground">
                              가격 기록이 짧아 지표를 계산하지 못했습니다
                            </span>
                            <InsufficientBadge />
                          </div>
                        </TableCell>
                      ) : (
                        <>
                          <TableCell className="text-right">
                            <TurnoverBadge value={item.turnoverChange} />
                          </TableCell>
                          <TableCell className="text-right">
                            <ReturnBadge value={item.momentum} />
                          </TableCell>
                          <TableCell className="text-right">
                            <ReturnBadge value={item.totalReturn2Y} />
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default MarketTrendTable
