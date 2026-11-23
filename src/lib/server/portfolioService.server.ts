import { prisma } from '#/lib/prisma'
import type {
  PortfolioCreateDTO,
  PortfolioDTO,
} from '#/interface/dto/portfolio'

import { getRequest } from '@tanstack/react-start/server'
import { auth } from '../auth'
import type { PrismaClient, Prisma } from '#/generated/prisma/client'
import {
  createPortfolioAssetDTO,
  createPortfolioDTO,
  createPortfolioMetricsDTO,
  createPortfolioSettingDTO,
} from '#/interface/dto/portfolio'
import type { RebalanceFrequency } from '#/interface/enum/rebalanceFrequency'

type PortfolioRow = Prisma.portfoliosGetPayload<{
  include: {
    portfolio_assets: true
    portfolio_settings: true
    portfolio_metrics: true
  }
}>

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export class PortfolioService {
  private prisma: PrismaClient

  private mapToDTO(portfolio: PortfolioRow): PortfolioDTO {
    const setting = portfolio.portfolio_settings
    const metrics = portfolio.portfolio_metrics
    if (!setting || !metrics)
      throw new Error(`Portfolio ${portfolio.id} is missing related records`)

    return createPortfolioDTO({
      id: portfolio.id,
      name: portfolio.name,
      initialAmount: portfolio.initial_amount.toNumber(),
      monthlyContribution: portfolio.monthly_contribution.toNumber(),
      created: portfolio.created,
      updated: portfolio.updated,
      description: portfolio.description || '',
      user_id: portfolio.user_id || '',
      assets: portfolio.portfolio_assets.map((asset) =>
        createPortfolioAssetDTO({
          id: asset.id,
          portfolio_id: asset.portfolio_id,
          symbol: asset.symbol,
          weight: asset.weight.toNumber(),
          shares: asset.shares?.toNumber() || 0,
          created: asset.created,
          updated: asset.updated,
        }),
      ),
      setting: createPortfolioSettingDTO({
        id: setting.id,
        portfolio_id: setting.portfolio_id,
        startDate: setting.start_date,
        endDate: setting.end_date,
        rebalanceFrequency: setting.rebalance_frequency as RebalanceFrequency,
        created: setting.created,
        updated: setting.updated,
      }),
      metrics: createPortfolioMetricsDTO({
        id: metrics.id,
        portfolio_id: metrics.portfolio_id,
        totalReturn: metrics.total_return?.toNumber() ?? 0,
        cagr: metrics.cagr?.toNumber() ?? 0,
        mdd: metrics.mdd?.toNumber() ?? 0,
        volatility: metrics.volatility?.toNumber() ?? 0,
        sharpRatio: metrics.sharp_ratio?.toNumber() ?? 0,
        finalAmount: metrics.final_amount?.toNumber() ?? 0,
        created: metrics.created_at,
        updated: metrics.updated_at,
      }),
    })
  }

  constructor() {
    this.prisma = prisma
  }

  async getPortfolios(): Promise<PortfolioDTO[]> {
    try {
      const session = await auth.api.getSession({
        headers: getRequest().headers,
      })
      if (!session) throw new Error('Unauthorized')

      const portfolios = await this.prisma.portfolios.findMany({
        where: {
          user_id: session.user.id,
        },
        // 최근에 만든 포트폴리오가 위에 오도록 정렬한다
        orderBy: { created: 'desc' },
        include: {
          portfolio_assets: true,
          portfolio_settings: true,
          portfolio_metrics: true,
        },
      })

      return portfolios.map((portfolio) => this.mapToDTO(portfolio))
    } catch (error) {
      // 장애를 빈 목록으로 감추지 않는다(docs/research.md 「TanStack Start 경계」)
      console.error('portfolio service list error', error)
      throw error
    }
  }

  async savePortfolio(
    portfolioData: PortfolioCreateDTO & { portfolio_id?: string },
  ): Promise<{ id: string }> {
    try {
      // 소유자는 클라이언트 값이 아니라 세션에서 정한다.
      // 이전에는 user_id가 비어 저장돼, 세션 사용자로 거르는 목록(getPortfolios)에 나오지 않았다
      const session = await auth.api.getSession({
        headers: getRequest().headers,
      })
      if (!session) throw new Error('Unauthorized')
      const userId = session.user.id

      // 저장 뒤 화면이 그 포트폴리오(상세·AI 분석)로 갈 수 있게 id를 돌려준다
      const { portfolio: saved } = await this.prisma.$transaction(async (tx) => {
        let portfolio
        if (portfolioData.portfolio_id) {
          // 다른 사용자의 포트폴리오는 수정하지 않는다
          const existing = await tx.portfolios.findUnique({
            where: { id: portfolioData.portfolio_id },
            select: { user_id: true },
          })
          if (!existing || existing.user_id !== userId) {
            throw new Error('Forbidden')
          }
          portfolio = await tx.portfolios.update({
            where: {
              id: portfolioData.portfolio_id,
            },
            data: {
              name: portfolioData.name,
              initial_amount: portfolioData.initialAmount,
              monthly_contribution: portfolioData.monthlyContribution,
              description: portfolioData.description,
              user_id: userId,
              // DB 기본값은 생성 때만 들어간다
              updated: new Date(),
            },
          })
          // 수정하면 지표가 다시 계산되므로 예전 지표로 쓴 AI 분석은 지운다
          await tx.portfolio_ai_analyses.deleteMany({
            where: { portfolio_id: portfolio.id },
          })
        } else {
          portfolio = await tx.portfolios.create({
            data: {
              name: portfolioData.name,
              initial_amount: portfolioData.initialAmount,
              monthly_contribution: portfolioData.monthlyContribution,
              description: portfolioData.description,
              user_id: userId,
            },
          })
        }

        const setting = await tx.portfolio_settings.upsert({
          where: { portfolio_id: portfolio.id },
          update: {
            start_date: portfolioData.setting.startDate,
            end_date: portfolioData.setting.endDate,
            rebalance_frequency: portfolioData.setting.rebalanceFrequency,
          },
          create: {
            portfolio_id: portfolio.id,
            start_date: portfolioData.setting.startDate,
            end_date: portfolioData.setting.endDate,
            rebalance_frequency: portfolioData.setting.rebalanceFrequency,
          },
        })

        await tx.portfolio_assets.deleteMany({
          where: { portfolio_id: portfolio.id },
        })

        const assets = await tx.portfolio_assets.createMany({
          data: portfolioData.assets.map((asset) => ({
            portfolio_id: portfolio.id,
            symbol: asset.symbol,
            weight: asset.weight,
            shares: asset.shares,
          })),
        })

        const metrics = await tx.portfolio_metrics.upsert({
          where: { portfolio_id: portfolio.id },

          update: {
            total_return: portfolioData.metrics.totalReturn,
            cagr: portfolioData.metrics.cagr,
            mdd: portfolioData.metrics.mdd,
            volatility: portfolioData.metrics.volatility,
            sharp_ratio: portfolioData.metrics.sharpRatio,
            final_amount: portfolioData.metrics.finalAmount,
          },
          create: {
            portfolio_id: portfolio.id,
            total_return: portfolioData.metrics.totalReturn,
            cagr: portfolioData.metrics.cagr,
            mdd: portfolioData.metrics.mdd,
            volatility: portfolioData.metrics.volatility,
            sharp_ratio: portfolioData.metrics.sharpRatio,
            final_amount: portfolioData.metrics.finalAmount,
          },
        })

        return {
          portfolio,
          setting,
          assets,
          metrics,
        }
      })

      return { id: saved.id }
    } catch (error) {
      console.error('portfolio service save error', error)
      throw error
    }
  }

  // 세션 사용자 id. 로그인하지 않았으면 오류
  private async getSessionUserId() {
    const session = await auth.api.getSession({
      headers: getRequest().headers,
    })
    if (!session) throw new Error('Unauthorized')
    return session.user.id
  }

  async getPortfolioById(id: string) {
    // 형식이 맞지 않는 id는 조회 오류가 아니라 없는 포트폴리오로 본다
    if (!UUID_PATTERN.test(id)) return null
    try {
      const userId = await this.getSessionUserId()
      // 다른 사용자의 포트폴리오는 존재 여부를 드러내지 않도록 없는 것으로 본다
      const portfolio = await this.prisma.portfolios.findFirst({
        where: { id, user_id: userId },
        include: {
          portfolio_assets: true,
          portfolio_settings: true,
          portfolio_metrics: true,
        },
      })
      if (!portfolio) return null

      return this.mapToDTO(portfolio)
    } catch (error) {
      console.error('portfolio service get error', error)
      throw error
    }
  }

  async deletePortfolio(portfolioId: string): Promise<PortfolioDTO | null> {
    if (!UUID_PATTERN.test(portfolioId)) return null
    try {
      const userId = await this.getSessionUserId()
      // 다른 사용자의 포트폴리오는 없는 것으로 보고 지우지 않는다
      const portfolioWithRelations = await this.prisma.portfolios.findFirst({
        where: { id: portfolioId, user_id: userId },
        include: {
          portfolio_assets: true,
          portfolio_settings: true,
          portfolio_metrics: true,
        },
      })

      if (!portfolioWithRelations) return null

      if (
        !portfolioWithRelations.portfolio_settings ||
        !portfolioWithRelations.portfolio_metrics
      )
        return null

      await this.prisma.portfolios.deleteMany({
        where: { id: portfolioId, user_id: userId },
      })

      return this.mapToDTO(portfolioWithRelations)
    } catch (error) {
      console.error('portfolio service delete error', error)
      throw error
    }
  }
}
