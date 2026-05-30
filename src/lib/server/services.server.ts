import { prisma } from '#/lib/prisma'

import { ETFService } from './etfService.server'
import { PortfolioService } from './portfolioService.server'
import { BenchmarkService } from './benchmarkService.server'
import { AuthGuestService } from './authGuestService.server'
import { MarketService } from './marketService.server'

export { prisma }

export function createETFService() {
  return new ETFService()
}

export function createPortfolioService() {
  return new PortfolioService()
}

export function createBenchmarkService() {
  return new BenchmarkService()
}

export function createAuthGuestService() {
  return new AuthGuestService()
}

export function createMarketService() {
  return new MarketService()
}

export async function checkDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ Database connection successful')
    return true
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    return false
  }
}

if (typeof process !== 'undefined') {
  process.on('beforeExit', async () => {
    await prisma.$disconnect()
  })
}
