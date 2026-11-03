import { createAiAnalysisService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

const portfolioIdSchema = z.object({ portfolioId: z.string() })

// 저장된 분석(없으면 null)
export const getPortfolioAnalysisFn = createServerFn({ method: 'GET' })
  .inputValidator(portfolioIdSchema)
  .handler(async ({ data }) => createAiAnalysisService().getAnalysis(data.portfolioId))

// 분석 실행: 글 조각 스트림을 돌려준다. 다 받으면 서버가 저장한다
export const analyzePortfolioFn = createServerFn({ method: 'POST' })
  .inputValidator(portfolioIdSchema)
  .handler(async ({ data }) => createAiAnalysisService().streamAnalysis(data.portfolioId))
