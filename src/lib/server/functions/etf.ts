import { createEtfService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'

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
