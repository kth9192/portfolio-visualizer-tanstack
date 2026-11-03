import { prisma } from '#/lib/prisma'

import { EtfService } from './etfService.server'
import { PortfolioService } from './portfolioService.server'
import { BenchmarkService } from './benchmarkService.server'
import { GuestAuthService } from './guestAuthService.server'
import { MarketService } from './marketService.server'
import { AiAnalysisService } from './aiAnalysisService.server'

export { prisma }

export function createEtfService() {
  return new EtfService()
}

export function createPortfolioService() {
  return new PortfolioService()
}

export function createBenchmarkService() {
  return new BenchmarkService()
}

export function createGuestAuthService() {
  return new GuestAuthService()
}

export function createMarketService() {
  return new MarketService()
}

export function createAiAnalysisService() {
  return new AiAnalysisService()
}

if (typeof process !== 'undefined') {
  process.on('beforeExit', async () => {
    await prisma.$disconnect()
  })
}
