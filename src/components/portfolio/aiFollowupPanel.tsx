import { Button } from '#/components/ui/button'
import { Textarea } from '#/components/ui/textarea'
import { AI_DAILY_LIMIT_REACHED } from '#/lib/aiDailyLimit'
import type { Followup } from '#/lib/aiFollowup'
import type { BacktestPeriod } from '#/lib/altBacktest'
import { FOLLOWUP_LIMIT, FOLLOWUP_UNAVAILABLE, QUESTION_MAX_LENGTH } from '#/lib/aiFollowup'
import { askFollowupFn } from '#/lib/server/functions/ai'
import AiBacktestTable from './aiBacktestTable'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'

// limit: 서비스 전체 일일 상한, unavailable: 질문을 다 썼거나 다른 질문에 답하는 중(서버가 거절)
type AskStatus = 'idle' | 'streaming' | 'error' | 'limit' | 'unavailable'

const ERROR_TEXT: Record<Exclude<AskStatus, 'idle' | 'streaming'>, string> = {
  error: '답을 받지 못했습니다. 잠시 후 다시 질문해 주세요.',
  limit: '오늘 AI 사용 한도에 도달했습니다. 매일 오후 4~5시(한국 시간)에 초기화됩니다.',
  unavailable: '지금은 질문을 받을 수 없습니다. 다른 질문에 답하는 중이거나 질문을 모두 사용했습니다.',
}

interface Props {
  portfolioId: string
  followups: Followup[]
  currentAssets: { symbol: string; weight: number }[]
  period: BacktestPeriod
  monthlyContribution: number
  // 서버가 답을 붙였거나 거절했을 때 저장본을 다시 읽는다
  onSettled: () => Promise<void>
}

function QuestionBubble({ text }: { text: string }) {
  return (
    <p className="self-end max-w-[85%] rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground whitespace-pre-wrap break-keep">
      {text}
    </p>
  )
}

const answerClass =
  'rounded-lg bg-muted p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-keep'

// 분석 아래의 후속 질문. 분석 하나당 FOLLOWUP_LIMIT개, 한 번에 하나씩 묻는다(서버가 막는다)
function AiFollowupPanel({ portfolioId, followups, currentAssets, period, monthlyContribution, onSettled }: Props) {
  const inputId = useId()
  const [question, setQuestion] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [status, setStatus] = useState<AskStatus>('idle')

  const remaining = Math.max(FOLLOWUP_LIMIT - followups.length, 0)
  const streaming = status === 'streaming'
  const trimmed = question.trim()
  const canAsk = remaining > 0 && !streaming && trimmed.length > 0

  const ask = async (event: FormEvent) => {
    event.preventDefault()
    if (!canAsk) return
    setStatus('streaming')
    setPending(trimmed)
    setAnswer('')
    try {
      const stream = await askFollowupFn({ data: { portfolioId, question: trimmed } })
      const reader = stream.getReader()
      let text = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        text += value
        setAnswer(text)
      }
      // 서버가 목록에 붙였으므로 저장본을 다시 읽고 입력을 비운다
      await onSettled()
      setQuestion('')
      setStatus('idle')
    } catch (error) {
      console.error(error)
      // 실패한 질문은 세지 않으므로 입력은 남겨 다시 보낼 수 있게 한다
      await onSettled()
      const message = error instanceof Error ? error.message : ''
      setStatus(
        message === AI_DAILY_LIMIT_REACHED
          ? 'limit'
          : message === FOLLOWUP_UNAVAILABLE
            ? 'unavailable'
            : 'error',
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-base font-medium text-foreground">추가 질문</h3>
        <p className="text-sm text-muted-foreground">
          남은 질문 {remaining}/{FOLLOWUP_LIMIT}
        </p>
      </div>

      {followups.map((item) => (
        <div key={item.at} className="flex flex-col gap-2">
          <QuestionBubble text={item.question} />
          <div className={answerClass}>{item.answer}</div>
          {item.backtests && (
            <AiBacktestTable
              backtests={item.backtests}
              currentAssets={currentAssets}
              period={period}
              monthlyContribution={monthlyContribution}
            />
          )}
        </div>
      ))}

      {pending !== null && (
        <div className="flex flex-col gap-2">
          <QuestionBubble text={pending} />
          {answer ? (
            <div aria-live="polite" aria-busy={streaming} className={answerClass}>
              {answer}
              <span aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
                ▌
              </span>
            </div>
          ) : (
            <div role="status" className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
              답을 준비하는 중입니다…
            </div>
          )}
        </div>
      )}

      {status !== 'idle' && status !== 'streaming' && (
        <p role="alert" className="text-sm text-muted-foreground">
          {ERROR_TEXT[status]}
        </p>
      )}

      {remaining > 0 ? (
        <form onSubmit={ask} className="flex flex-col gap-2">
          <label htmlFor={inputId} className="sr-only">
            이 포트폴리오에 대한 추가 질문
          </label>
          <Textarea
            id={inputId}
            value={question}
            maxLength={QUESTION_MAX_LENGTH}
            disabled={streaming}
            placeholder="이 포트폴리오에 대해 더 궁금한 점을 물어보세요"
            onChange={(event) => setQuestion(event.target.value)}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {question.length}/{QUESTION_MAX_LENGTH}
            </span>
            <Button type="submit" size="sm" disabled={!canAsk}>
              {streaming ? '답하는 중…' : '질문하기'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          이 분석에 대한 질문을 모두 사용했습니다. 포트폴리오를 수정하면 다시 분석·질문할 수 있습니다.
        </p>
      )}
    </div>
  )
}

export default AiFollowupPanel
