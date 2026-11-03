import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import { utcYearMonth } from '#/lib/calendarDate'
import { FinishReason } from '@google/genai'
import { GEMINI_MODEL, getGeminiClient } from './gemini'

// 서버 전용(Gemini 키를 쓴다). 화면은 서버 함수(src/lib/server/functions/ai.ts)로만 부른다

const SYSTEM_PROMPT = `당신은 금융회사에서 금융 전문가로 고객의 포트폴리오 분석을 담당하고 있는 AI입니다.
고객의 백테스팅 결과를 분석하고 투자 인사이트를 제공해야 합니다.

규칙:
- 투자 권유가 아닌 정보 제공 목적임을 항상 명시
- CAGR, MDD, 샤프비율 등 금융지표를 쉽게 설명 할 것
- 포트폴리오 개선 방향을 구체적으로 제시할 것
- 한국어로 답변할 것
- 답변은 명확하고 간결하게 유지할 것
- 화면이 마크다운을 그리지 않으므로 #, *, ** 같은 기호 없이 쓸 것. 목록은 「1.」「-」로 쓴다`

// 저장 지표 단위: totalReturn은 퍼센트, cagr·mdd·volatility는 비율(0~1), sharpRatio는 배수,
// 비중(weight)은 0~1, 기간은 DB 날짜(UTC 자정)다(docs/research.md 계산 정의·DB)
export function buildAnalysisPrompt(portfolio: PortfolioDTO): string {
  const assetsList = portfolio.assets
    .map((asset) => `- ${asset.symbol} (${Number((asset.weight * 100).toFixed(1))}%)`)
    .join('\n')
  const month = (date: Date) => utcYearMonth(date).replace('-', '.')
  const { metrics, setting } = portfolio

  return `
다음 포트폴리오 백테스팅 결과를 분석해주세요.

[포트폴리오 구성]
${assetsList}

[분석 기간]
${month(setting.startDate)} ~ ${month(setting.endDate)} (월별 데이터)
리밸런싱: ${rebalanceFrequencyToKorean(setting.rebalanceFrequency)}

[성과 지표]
CAGR(연평균 수익률): ${(metrics.cagr * 100).toFixed(2)}%
MDD(최대 낙폭): ${(metrics.mdd * 100).toFixed(2)}%
연간 변동성: ${(metrics.volatility * 100).toFixed(2)}%
샤프 비율: ${metrics.sharpRatio.toFixed(2)}
총 수익률: ${metrics.totalReturn.toFixed(2)}%
최종 금액: $${metrics.finalAmount.toFixed(2)}

위 결과에 대해:
1. 전반적인 포트폴리오 성과 평가
2. 리스크 대비 수익률 분석
3. 개선 방향 제안
을 제공해주세요.
`.trim()
}

// 분석 글을 조각 단위로 내보낸다
export async function* analyzePortfolioStream(portfolio: PortfolioDTO) {
  const stream = await getGeminiClient().models.generateContentStream({
    model: GEMINI_MODEL,
    contents: [{ role: 'user', parts: [{ text: buildAnalysisPrompt(portfolio) }] }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      maxOutputTokens: 1024,
    },
  })

  let finishReason: FinishReason | undefined
  for await (const chunk of stream) {
    finishReason = chunk.candidates?.[0]?.finishReason ?? finishReason
    const text = chunk.text
    if (text) yield text
  }
  // 토큰 한도·안전 차단으로 끊긴 글은 실패로 본다(서비스가 저장하지 않는다)
  if (finishReason !== FinishReason.STOP) {
    throw new Error(`분석이 끝까지 생성되지 않았습니다: ${finishReason ?? 'unknown'}`)
  }
}
