import { createEtfService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

export const getEtfList = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createEtfService()
    return etfService.getEtfList()
  },
)

export const getEtfTrend = createServerFn({ method: 'GET' }).handler(
  async () => {
    const etfService = createEtfService()
    return etfService.getTrends()
  },
)

// 포트폴리오 종목의 섹터·보유 종목만 읽는다(getEtfList는 전체 테이블을 읽는다)
export const getEtfComposition = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ symbols: z.array(z.string().max(20)).max(50) }))
  .handler(async ({ data }) => createEtfService().getComposition(data.symbols))

// ETF 상세의 기본 정보(없는 심볼이면 null)
export const getEtfDetail = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ symbol: z.string().min(1).max(20) }))
  .handler(async ({ data }) => createEtfService().getEtfDetail(data.symbol))
