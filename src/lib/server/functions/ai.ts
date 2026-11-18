import { questionSchema } from '#/lib/aiFollowup'
import { createAiAnalysisService } from '#/lib/server/services.server'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'

const portfolioIdSchema = z.object({ portfolioId: z.string() })

// 저장된 분석(없으면 null)
export const getPortfolioAnalysisFn = createServerFn({ method: 'GET' })
  .validator(portfolioIdSchema)
  .handler(async ({ data }) => createAiAnalysisService().getAnalysis(data.portfolioId))

// 분석 실행: 글 조각 스트림을 돌려준다. 다 받으면 서버가 저장한다
export const analyzePortfolioFn = createServerFn({ method: 'POST' })
  .validator(portfolioIdSchema)
  .handler(async ({ data }) => createAiAnalysisService().streamAnalysis(data.portfolioId))

// 후속 질문: 답 조각 스트림을 돌려준다. 다 받으면 서버가 대화 목록에 붙인다
export const askFollowupFn = createServerFn({ method: 'POST' })
  .validator(portfolioIdSchema.extend({ question: questionSchema }))
  .handler(async ({ data }) =>
    createAiAnalysisService().streamFollowup(data.portfolioId, data.question),
  )
