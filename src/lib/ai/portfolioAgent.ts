import type { PortfolioDTO } from '#/interface/dto/portfolio'
import { rebalanceFrequencyToKorean } from '#/interface/enum/rebalanceFrequency'
import { utcYearMonth } from '#/lib/calendarDate'
import type { Content, FunctionCall, GenerateContentConfig, Part, Tool } from '@google/genai'
import { FinishReason, FunctionCallingConfigMode } from '@google/genai'
import { MAX_ALTERNATIVES } from '#/lib/altBacktest'
import type { Followup } from '#/lib/aiFollowup'
import type { AnalysisContext } from './analysisContext'
import { GEMINI_MODEL, getGeminiClient } from './gemini'

// 서버 전용(Gemini 키를 쓴다). 화면은 서버 함수(src/lib/server/functions/ai.ts)로만 부른다

const SYSTEM_PROMPT = `당신은 금융회사에서 금융 전문가로 고객의 포트폴리오 분석을 담당하고 있는 AI입니다.
고객의 백테스팅 결과를 분석하고 투자 인사이트를 제공해야 합니다.

규칙:
- 투자 권유가 아닌 정보 제공 목적임을 항상 명시
- CAGR, MDD, 샤프비율, 소르티노·칼마 비율 등 금융지표를 쉽게 설명 할 것
- 포트폴리오 개선 방향을 구체적으로 제시할 것
- 숫자는 입력에 있는 값만 그대로 인용할 것. 비중·지표를 새로 계산하거나 바꿔 쓰지 말 것
- 같은 기간 벤치마크와 비교해 어떤 점이 낫고 못한지 말할 것
- 섹터 비중·보유 종목이 있으면 특정 섹터 쏠림과 여러 ETF에 겹치는 종목을 짚을 것. 이 자료는 현재 구성 기준이라 과거 분석 기간의 구성과 다를 수 있음을 밝힐 것
- 한국어로 답변할 것
- 답변은 명확하고 간결하게 유지할 것
- 화면이 마크다운을 그리지 않으므로 #, *, ** 같은 기호 없이 쓸 것. 번호 목록은 줄 맨 앞에 1. 2. 처럼 숫자와 마침표로, 일반 목록은 하이픈(-)과 공백으로 시작한다. 번호나 하이픈을 괄호·따옴표로 감싸지 말 것`

// 후속 질문: 분석 규칙에 질문 범위·길이 규칙을 더한다
const FOLLOWUP_SYSTEM_PROMPT = `${SYSTEM_PROMPT}
- 지금은 위 분석을 읽은 고객의 추가 질문에 답한다. 이 포트폴리오·분석·입력 자료와 관련된 질문에만 답하고, 관련 없는 질문이면 이 포트폴리오에 대한 질문만 받을 수 있다고 짧게 답할 것
- 특정 종목·ETF를 사라, 팔라고 권하지 말 것
- 입력에 없는 정보가 필요하면 지금 자료로는 알 수 없다고 말할 것
- 비중을 바꾸거나 다른 ETF를 넣은 결과(수익률·낙폭 등)를 물으면 짐작하지 말고 run_backtest 도구로 계산할 것. 대안은 질문에 나온 것만, 최대 ${MAX_ALTERNATIVES}개
- 도구 결과의 숫자만 인용하고, 계산하지 못한 대안은 그 이유를 말할 것. 모든 지표가 답 아래 비교표에 나오므로 지표를 모두 나열하지 말고 질문에 답하는 데 필요한 숫자만 쓸 것
- 분석을 되풀이하지 말고 질문에만 답할 것. 길이는 5~10문장 안쪽`

export const RUN_BACKTEST = 'run_backtest'

// 대안 백테스트 도구. 고를 수 있는 ETF를 enum으로 알려 준다(서버가 다시 검증한다, src/lib/altBacktest.ts)
function backtestTool(etfs: { symbol: string; name: string | null }[]): Tool {
  return {
    functionDeclarations: [
      {
        name: RUN_BACKTEST,
        description:
          '이 포트폴리오와 같은 기간·시작 금액·리밸런싱·적립액으로 비중만 바꾼 대안을 백테스트하고, 원래 포트폴리오와 함께 지표(총 수익률, CAGR, MDD, 변동성, 샤프·소르티노·칼마)를 돌려준다. ' +
          `고를 수 있는 ETF: ${etfs.map((etf) => (etf.name ? `${etf.symbol}(${etf.name})` : etf.symbol)).join(', ')}`,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            alternatives: {
              type: 'array',
              minItems: 1,
              maxItems: MAX_ALTERNATIVES,
              items: {
                type: 'object',
                properties: {
                  assets: {
                    type: 'array',
                    description: '대안의 전체 구성. 비중 합은 100',
                    items: {
                      type: 'object',
                      properties: {
                        symbol: { type: 'string', enum: etfs.map((etf) => etf.symbol) },
                        weight: { type: 'number', description: '비중(퍼센트, 0~100)' },
                      },
                      required: ['symbol', 'weight'],
                    },
                  },
                },
                required: ['assets'],
              },
            },
          },
          required: ['alternatives'],
        },
      },
    ],
  }
}

const percent = (ratio: number) => `${(ratio * 100).toFixed(2)}%`
// 소르티노·칼마는 하락·낙폭이 없으면 null이다
const ratio = (value: number | null) => (value === null ? '계산 불가(하락 없음)' : value.toFixed(2))
const month = (yearMonth: string) => yearMonth.replace('-', '.')

// 저장 지표 단위: totalReturn은 퍼센트, cagr·mdd·volatility는 비율(0~1), sharpRatio는 배수,
// 비중(weight)은 0~1, 기간은 DB 날짜(UTC 자정)다(docs/research.md 계산 정의·DB).
// context의 비율은 모두 0~1이다
export function buildAnalysisPrompt(portfolio: PortfolioDTO, context: AnalysisContext): string {
  const infoBySymbol = new Map(context.assets.map((info) => [info.symbol, info]))
  const assetsList = portfolio.assets
    .map((asset) => {
      const info = infoBySymbol.get(asset.symbol)
      const detail = [info?.name, info?.category].filter(Boolean).join(', ')
      const weight = Number((asset.weight * 100).toFixed(1))
      return `- ${asset.symbol} (${weight}%)${detail ? ` — ${detail}` : ''}`
    })
    .join('\n')
  const { metrics, setting } = portfolio

  const yearly = context.yearlyReturns
    .map(
      ({ year, return: r, months }) =>
        `- ${year}년: ${percent(r)}${months < 12 ? ` (${months}개월)` : ''}`,
    )
    .join('\n')
  const { drawdown } = context
  const drawdownText = drawdown
    ? `${month(drawdown.peakMonth)} 고점 → ${month(drawdown.troughMonth)} 저점 (${percent(drawdown.depth)}), ` +
      (drawdown.recoveryMonth
        ? `${month(drawdown.recoveryMonth)}에 고점 회복`
        : '기간 끝까지 고점을 회복하지 못함')
    : '낙폭 없음'
  const benchmarks = context.benchmarks
    .map(
      (b) =>
        `- ${b.symbol}: CAGR ${percent(b.cagr)}, MDD ${percent(b.mdd)}, ` +
        `연간 변동성 ${percent(b.volatility)}, 총 수익률 ${percent(b.totalReturn)}, ` +
        `소르티노 ${ratio(b.sortino)}, 칼마 ${ratio(b.calmar)}`,
    )
    .join('\n')
  const lookThroughText = buildLookThroughText(context.lookThrough)
  const { contribution } = context
  const contributionText = contribution
    ? `\n\n[적립식]
매달 $${contribution.monthly.toFixed(2)} 적립(첫 달을 뺀 매달 말, 목표 비중대로 매수, ${contribution.months}회)
넣은 원금: $${contribution.invested.toFixed(2)} / 평가 금액: $${contribution.finalValue.toFixed(2)} / 원금 대비: ${contribution.gainRate >= 0 ? '+' : ''}${percent(contribution.gainRate)}
투자자 수익률(IRR, 연): ${contribution.irr === null ? '계산 불가' : percent(contribution.irr)}
위 성과 지표(CAGR·MDD·변동성·비율·총 수익률)는 입금 효과를 뺀 운용 성과다. 원금 대비 수익률과 섞지 말 것.`
    : ''

  return `
다음 포트폴리오 백테스팅 결과를 분석해주세요.

[포트폴리오 구성]
${assetsList}

[분석 기간]
${month(utcYearMonth(setting.startDate))} ~ ${month(utcYearMonth(setting.endDate))} (월별 데이터)
리밸런싱: ${rebalanceFrequencyToKorean(setting.rebalanceFrequency)}

[성과 지표]
CAGR(연평균 수익률): ${percent(metrics.cagr)}
MDD(최대 낙폭): ${percent(metrics.mdd)}
연간 변동성: ${percent(metrics.volatility)}
샤프 비율(무위험 수익률 0 기준): ${metrics.sharpRatio.toFixed(2)}
소르티노 비율(CAGR ÷ 하락 변동성, 무위험 수익률 0 기준): ${ratio(context.riskRatios.sortino)}
칼마 비율(CAGR ÷ |MDD|): ${ratio(context.riskRatios.calmar)}
총 수익률: ${metrics.totalReturn.toFixed(2)}%
최종 금액: $${metrics.finalAmount.toFixed(2)}${contributionText}

[최대 낙폭 구간]
${drawdownText}

[연도별 수익률]
${yearly || '자료 없음'}

[같은 기간 벤치마크]
${benchmarks || '자료 없음'}

${lookThroughText}

위 결과에 대해:
1. 전반적인 포트폴리오 성과 평가(벤치마크 대비)
2. 리스크 대비 수익률 분석(최대 낙폭 구간과 연도별 흐름 포함)
3. 개선 방향 제안
을 제공해주세요.
`.trim()
}

// 섹터 비중·주요 보유 종목(포트폴리오 전체 대비). 자료가 없으면 그렇다고만 쓴다
function buildLookThroughText(lookThrough: AnalysisContext['lookThrough']): string {
  if (!lookThrough) return '[섹터 비중·주요 보유 종목]\n자료 없음'
  const sectors = lookThrough.sectors.map((s) => `- ${s.sector}: ${percent(s.weight)}`)
  if (lookThrough.uncovered.symbols.length > 0) {
    sectors.push(
      `- 섹터 자료 없음(채권·현금성 등 ${lookThrough.uncovered.symbols.join(', ')}): ${percent(lookThrough.uncovered.weight)}`,
    )
  }
  const holdings = lookThrough.holdings.map(
    (h) => `- ${h.name}: ${percent(h.weight)} (${h.sources.join(', ')})`,
  )
  return `[섹터 비중 (ETF 현재 구성 기준, 포트폴리오 전체 대비)]
${sectors.join('\n')}

[주요 보유 종목 (ETF별 상위 10개만 합산한 근사치, 괄호는 그 종목을 가진 ETF)]
${holdings.join('\n') || '자료 없음'}`
}

const userText = (text: string): Content => ({ role: 'user', parts: [{ text }] })
const modelText = (text: string): Content => ({ role: 'model', parts: [{ text }] })

// 후속 질문 대화: 분석 입력 → 저장 분석 → 앞선 질문·답 → 새 질문 순서로 보낸다
export function buildFollowupContents(
  portfolio: PortfolioDTO,
  context: AnalysisContext,
  analysis: string,
  history: Followup[],
  question: string,
): Content[] {
  return [
    userText(buildAnalysisPrompt(portfolio, context)),
    modelText(analysis),
    ...history.flatMap((item) => [userText(item.question), modelText(item.answer)]),
    userText(question),
  ]
}

// Gemini 답을 조각 단위로 내보낸다. 토큰 한도·안전 차단으로 끊긴 글은 실패로 본다(서비스가 저장하지 않는다)
async function* streamGemini(
  contents: Content[],
  systemInstruction: string,
  maxOutputTokens: number,
  // 도구 결과를 돌려주는 두 번째 호출은 도구 정의를 그대로 두고 호출만 끈다
  extra: Pick<GenerateContentConfig, 'tools' | 'toolConfig'> = {},
) {
  const stream = await getGeminiClient().models.generateContentStream({
    model: GEMINI_MODEL,
    contents,
    config: { systemInstruction, maxOutputTokens, ...extra },
  })

  let finishReason: FinishReason | undefined
  for await (const chunk of stream) {
    finishReason = chunk.candidates?.[0]?.finishReason ?? finishReason
    const text = chunk.text
    if (text) yield text
  }
  if (finishReason !== FinishReason.STOP) {
    throw new Error(`답이 끝까지 생성되지 않았습니다: ${finishReason ?? 'unknown'}`)
  }
}

// 분석 글. 끊기면 저장하지 않으므로 여유를 둔다(3.5 실측 출력 약 500토큰)
export function analyzePortfolioStream(portfolio: PortfolioDTO, context: AnalysisContext) {
  return streamGemini([userText(buildAnalysisPrompt(portfolio, context))], SYSTEM_PROMPT, 2048)
}

export interface FollowupTools {
  // 도구에 실을 ETF 목록(앱 DB에 있는 것)
  etfs: { symbol: string; name: string | null }[]
  // 도구 호출 인자를 받아 계산하고 모델에 돌려줄 결과를 낸다. 던지면 질문 전체가 실패한다
  runBacktest: (args: unknown) => Promise<Record<string, unknown>>
  // 두 번째 Gemini 호출 직전에 한 번 부른다(하루 상한을 센다). 도구 이름과 상관없이 부르고, 던지면 계산·호출 없이 끝난다
  beforeSecondCall: () => Promise<void>
}

// 후속 질문의 답. 첫 호출에 도구를 붙인다. 바로 글로 답하면 그대로 끝(호출 1회),
// 도구를 부르면 계산 결과를 돌려주고 도구를 끈 두 번째 호출로 답을 받는다(호출 2회, 도구는 질문당 한 번).
// 분석보다 짧게 답하라고 지시하지만 끊김 여유는 분석과 같게 둔다
export async function* askFollowupStream(
  portfolio: PortfolioDTO,
  context: AnalysisContext,
  analysis: string,
  history: Followup[],
  question: string,
  tools: FollowupTools,
): AsyncGenerator<string> {
  const contents = buildFollowupContents(portfolio, context, analysis, history, question)
  const tool = backtestTool(tools.etfs)
  const stream = await getGeminiClient().models.generateContentStream({
    model: GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: FOLLOWUP_SYSTEM_PROMPT,
      maxOutputTokens: 2048,
      tools: [tool],
      toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO } },
    },
  })

  // 모델 차례의 부분을 모두 모은다. 두 번째 호출에 그대로 돌려줘야 한다(도구 호출에 붙은 thought signature 포함)
  const modelParts: Part[] = []
  let finishReason: FinishReason | undefined
  for await (const chunk of stream) {
    const candidate = chunk.candidates?.[0]
    finishReason = candidate?.finishReason ?? finishReason
    for (const part of candidate?.content?.parts ?? []) {
      modelParts.push(part)
      if (part.text && !part.thought) yield part.text
    }
  }
  if (finishReason !== FinishReason.STOP) {
    throw new Error(`답이 끝까지 생성되지 않았습니다: ${finishReason ?? 'unknown'}`)
  }
  const calls = modelParts.flatMap((part) => (part.functionCall ? [part.functionCall] : []))
  if (calls.length === 0) return
  await tools.beforeSecondCall()

  // 한 번에 여러 호출이 와도 첫 호출만 계산한다(나머지도 거절로 답해야 모델이 대화를 잇는다)
  const responses: Part[] = []
  for (const [index, call] of calls.entries()) {
    responses.push({
      functionResponse: {
        id: call.id,
        name: call.name,
        response:
          index === 0 && call.name === RUN_BACKTEST
            ? await tools.runBacktest(call.args)
            : { error: rejectedCallMessage(call) },
      },
    })
  }
  yield* streamGemini(
    [...contents, { role: 'model', parts: modelParts }, { role: 'user', parts: responses }],
    FOLLOWUP_SYSTEM_PROMPT,
    2048,
    { tools: [tool], toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.NONE } } },
  )
}

const rejectedCallMessage = (call: FunctionCall) =>
  call.name === RUN_BACKTEST
    ? '도구는 질문당 한 번만 쓸 수 있습니다'
    : `없는 도구입니다: ${call.name ?? ''}`
