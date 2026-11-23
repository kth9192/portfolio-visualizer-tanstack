import type { BacktestPeriod } from '#/lib/altBacktest'
import { Button } from '#/components/ui/button'
import { queryKeys } from '#/lib/hooks/query/keys'
import { AI_DAILY_LIMIT_REACHED } from '#/lib/aiDailyLimit'
import { analyzePortfolioFn, getPortfolioAnalysisFn } from '#/lib/server/functions/ai'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Info, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import AiFollowupPanel from './aiFollowupPanel'

// limit: 서비스 전체 일일 상한에 걸림(재시도해도 같은 결과라 오류와 나눈다)
type RunStatus = 'idle' | 'streaming' | 'error' | 'limit'

// 백테스트 화면의 「저장하고 AI 분석」이 이 주소 조각(#)으로 상세를 연다
export const AI_ANALYSIS_ANCHOR = 'ai-analysis'

// 상세 화면의 AI 분석. 버튼을 눌렀을 때만 실행하고, 서버가 끝까지 받은 결과를 저장해 다음에 다시 보여 준다.
// 포트폴리오당 한 번만 분석한다(서버가 막는다). 수정하면 분석이 지워져 다시 받을 수 있다
// assets·setting: 현재 구성·기간(후속 질문의 대안 비교표 첫 줄과 링크). 수정하면 분석이 지워지므로 분석 당시와 같다
function AiAnalysisSection({
  portfolioId,
  assets,
  setting,
  monthlyContribution,
}: {
  portfolioId: string
  assets: { symbol: string; weight: number }[]
  setting: BacktestPeriod
  monthlyContribution: number
}) {
  const queryClient = useQueryClient()
  const queryKey = queryKeys.portfolios.analysis(portfolioId)
  const saved = useQuery({
    queryKey,
    queryFn: () => getPortfolioAnalysisFn({ data: { portfolioId } }),
    staleTime: Infinity,
  })
  const [status, setStatus] = useState<RunStatus>('idle')
  const [streamingText, setStreamingText] = useState('')
  const sectionRef = useRef<HTMLElement>(null)

  // 상세는 데이터를 받은 뒤에 이 섹션을 그리므로 라우터의 # 이동으로는 닿지 않는다. 직접 스크롤한다.
  // 위 카드(구성·배당)가 늦게 그려지며 섹션을 밀어내므로(2026-11-23 관측: 611px 아래로 밀림)
  // 3초 동안 자리가 바뀌면 다시 맞춘다. 사용자가 스크롤을 건드리면 멈춘다
  useEffect(() => {
    if (window.location.hash !== `#${AI_ANALYSIS_ANCHOR}`) return
    const until = performance.now() + 3000
    let frame = 0
    let settledTop: number | undefined
    const stop = () => cancelAnimationFrame(frame)
    const follow = () => {
      const section = sectionRef.current
      // 맞춘 뒤 자리가 바뀌었을 때만 다시 맞춘다
      if (
        section &&
        (settledTop === undefined ||
          Math.abs(section.getBoundingClientRect().top - settledTop) > 1)
      ) {
        section.scrollIntoView({ block: 'start' })
        settledTop = section.getBoundingClientRect().top
      }
      if (performance.now() < until) frame = requestAnimationFrame(follow)
    }
    follow()
    const events = ['wheel', 'touchstart', 'keydown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { once: true }))
    return () => {
      stop()
      events.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [])

  const run = async () => {
    setStatus('streaming')
    setStreamingText('')
    try {
      const stream = await analyzePortfolioFn({ data: { portfolioId } })
      const reader = stream.getReader()
      let text = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        text += value
        setStreamingText(text)
      }
      // 서버가 저장을 마쳤으므로 저장본을 다시 읽는다
      await queryClient.invalidateQueries({ queryKey })
      setStatus('idle')
    } catch (error) {
      console.error(error)
      // 다른 탭에서 이미 분석을 마쳐 거절됐을 수 있다. 저장본이 있으면 그것을 보여 준다
      await queryClient.invalidateQueries({ queryKey })
      const limited = error instanceof Error && error.message === AI_DAILY_LIMIT_REACHED
      setStatus(queryClient.getQueryData(queryKey) ? 'idle' : limited ? 'limit' : 'error')
    }
  }

  const streaming = status === 'streaming'
  const content = streaming ? streamingText : saved.data?.content

  return (
    <section
      ref={sectionRef}
      id={AI_ANALYSIS_ANCHOR}
      className="flex flex-col gap-4 bg-card rounded-xl border border-border p-6 scroll-mt-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-lg font-medium tracking-tight">
            <Sparkles aria-hidden="true" className="size-5 text-primary" />
            AI 분석
          </h2>
          <p className="text-sm text-muted-foreground">
            저장된 성과 지표를 바탕으로 AI가 쓴 해설입니다.
            {saved.data && !streaming && ` ${format(saved.data.updatedAt, 'yyyy.MM.dd')} 분석`}
          </p>
        </div>
        {!saved.data && (
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            disabled={streaming || saved.isLoading}
            onClick={run}
          >
            {streaming ? '분석 중…' : 'AI 분석 받기'}
          </Button>
        )}
      </div>

      {saved.isLoading ? (
        <div
          role="status"
          className="h-24 rounded-lg bg-muted animate-pulse motion-reduce:animate-none"
        >
          <span className="sr-only">저장된 분석을 불러오는 중입니다</span>
        </div>
      ) : status === 'limit' && !saved.isError ? (
        <div role="alert" className="flex flex-col gap-1 rounded-lg bg-muted p-4 text-sm">
          <p className="font-medium text-foreground">오늘 AI 분석 한도에 도달했습니다</p>
          <p className="text-muted-foreground">
            서비스 전체 하루 한도입니다. 매일 오후 4~5시(한국 시간)에 초기화됩니다.
          </p>
        </div>
      ) : status === 'error' || saved.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-lg border border-destructive/20 p-6 text-center"
        >
          <h3 className="text-base font-semibold text-foreground">
            {saved.isError ? '저장된 분석을 불러오지 못했습니다' : 'AI 분석을 받지 못했습니다'}
          </h3>
          <p className="text-sm text-muted-foreground">잠시 후 다시 시도해 주세요.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => (saved.isError ? saved.refetch() : run())}
          >
            다시 시도
          </Button>
        </div>
      ) : content ? (
        <div
          aria-live={streaming ? 'polite' : undefined}
          aria-busy={streaming}
          className="rounded-lg bg-muted p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-keep"
        >
          {content}
          {streaming && (
            <span aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
              ▌
            </span>
          )}
        </div>
      ) : streaming ? (
        <div role="status" className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
          분석을 준비하는 중입니다…
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          버튼을 누르면 이 포트폴리오의 성과와 위험을 AI가 풀어서 설명합니다.
        </p>
      )}

      {saved.data && !streaming && (
        <AiFollowupPanel
          portfolioId={portfolioId}
          followups={saved.data.followups}
          currentAssets={assets}
          period={setting}
          monthlyContribution={monthlyContribution}
          onSettled={() => queryClient.invalidateQueries({ queryKey })}
        />
      )}

      <p
        role="note"
        className="flex items-start gap-2 text-xs text-muted-foreground"
      >
        <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        투자 권유가 아닌 참고용 정보입니다. AI는 틀린 내용을 말할 수 있습니다.
        {saved.data && !streaming && ' 분석은 포트폴리오를 수정하면 다시 받을 수 있습니다.'}
      </p>
    </section>
  )
}

export default AiAnalysisSection
