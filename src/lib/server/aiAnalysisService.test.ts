import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AI_DAILY_LIMIT_REACHED } from '#/lib/aiDailyLimit'

interface Row {
  id: string
  portfolio_id: string
  content: string
  model: string
  updated_at: Date
}

// portfolio_ai_analyses 한 테이블과 일일 카운터(ai_daily_usage 오늘 행)를 흉내 낸다.
// 카운터 UPSERT의 동시성은 SQL이 보장하므로 여기서는 결과 규칙만 따라 한다
const { table, fakePrisma, agent, usage } = vi.hoisted(() => {
  const usageState = { count: null as number | null, failWith: null as Error | null }
  const rows: Row[] = []
  let seq = 0
  const matches = (row: Row, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, cond]) => {
      const value = row[key as keyof Row]
      if (cond && typeof cond === 'object' && 'lt' in cond) {
        return (value as Date) < (cond as { lt: Date }).lt
      }
      return value === cond
    })
  const client = {
    // takeDailyQuota의 UPSERT: 오늘 행이 없으면 1로 넣고, 있으면 상한 미만일 때만 올린다
    $queryRaw: vi.fn(async (_sql: TemplateStringsArray, limit: number) => {
      if (usageState.failWith) throw usageState.failWith
      if (usageState.count === null) usageState.count = 1
      else if (usageState.count < limit) usageState.count += 1
      else return []
      return [{ count: usageState.count }]
    }),
    portfolio_ai_analyses: {
      create: vi.fn(async ({ data }: { data: Omit<Row, 'id'> }) => {
        if (rows.some((r) => r.portfolio_id === data.portfolio_id)) {
          throw Object.assign(new Error('unique'), { code: 'P2002' })
        }
        const row = { id: `slot-${++seq}`, ...data }
        rows.push(row)
        return row
      }),
      updateMany: vi.fn(
        async ({ where, data }: { where: Record<string, unknown>; data: Partial<Row> }) => {
          const hits = rows.filter((r) => matches(r, where))
          hits.forEach((r) => Object.assign(r, data))
          return { count: hits.length }
        },
      ),
      deleteMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        const before = rows.length
        for (let i = rows.length - 1; i >= 0; i--) {
          if (matches(rows[i], where)) rows.splice(i, 1)
        }
        return { count: before - rows.length }
      }),
      findUnique: vi.fn(
        async ({ where }: { where: { portfolio_id: string } }) =>
          rows.find((r) => r.portfolio_id === where.portfolio_id) ?? null,
      ),
    },
  }
  const agentState = {
    chunks: [] as string[],
    failAfter: -1,
    onChunk: (_i: number) => {},
    started: 0, // Gemini 요청 횟수(제너레이터 본문 진입)
  }
  return { table: rows, fakePrisma: client, agent: agentState, usage: usageState }
})

vi.mock('#/lib/prisma', () => ({ prisma: fakePrisma }))
vi.mock('#/lib/ai/portfolioAgent', () => ({
  async *analyzePortfolioStream() {
    agent.started += 1
    for (const [i, chunk] of agent.chunks.entries()) {
      if (i === agent.failAfter) throw new Error('gemini failed')
      agent.onChunk(i)
      yield chunk
    }
  },
}))
vi.mock('./portfolioService.server', () => ({
  PortfolioService: class {
    getPortfolioById = async (id: string) => ({ id })
  },
}))
vi.mock('./etfService.server', () => ({ EtfService: class {} }))
vi.mock('./benchmarkService.server', () => ({ BenchmarkService: class {} }))

const { AiAnalysisService, claimSlot, takeDailyQuota } = await import('./aiAnalysisService.server')

const PID = 'p1'

const readAll = async (stream: ReadableStream<string>) => {
  let text = ''
  const reader = stream.getReader()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return text
    text += value
  }
}

const makeService = () => {
  const service = new AiAnalysisService()
  // loadContext는 DB 여러 곳을 읽는다. 자리 잡기만 보려고 비운다
  ;(service as unknown as { loadContext: () => Promise<object> }).loadContext = async () => ({ context: {}, points: [] })
  return service
}

beforeEach(() => {
  table.length = 0
  agent.chunks = ['좋은 ', '포트폴리오']
  agent.failAfter = -1
  agent.onChunk = () => {}
  agent.started = 0
  usage.count = null
  usage.failWith = null
  fakePrisma.$queryRaw.mockClear()
  vi.stubEnv('AI_DAILY_LIMIT', '10')
})

describe('claimSlot', () => {
  it('분석 중이거나 분석이 있으면 자리를 주지 않는다', async () => {
    expect(await claimSlot(PID)).toBeTruthy()
    expect(await claimSlot(PID)).toBeNull()
    table[0].content = '완료된 분석'
    table[0].updated_at = new Date(0)
    expect(await claimSlot(PID)).toBeNull()
  })

  it('오래 비어 있는 자리(서버가 도중에 죽은 경우)는 다시 잡는다', async () => {
    const first = await claimSlot(PID)
    table[0].updated_at = new Date(Date.now() - 6 * 60 * 1000)
    expect(await claimSlot(PID)).toBe(first)
  })
})

describe('AiAnalysisService.streamAnalysis', () => {
  it('끝까지 받으면 저장하고, 두 번째 분석은 거절한다', async () => {
    const service = makeService()
    expect(await readAll(await service.streamAnalysis(PID))).toBe('좋은 포트폴리오')
    expect((await service.getAnalysis(PID))?.content).toBe('좋은 포트폴리오')
    await expect(service.streamAnalysis(PID)).rejects.toThrow('이미 분석')
  })

  it('분석 중인 자리는 저장본으로 보지 않는다', async () => {
    await claimSlot(PID)
    expect(await makeService().getAnalysis(PID)).toBeNull()
  })

  it('도중에 실패하면 자리를 돌려줘 다시 분석할 수 있다', async () => {
    const service = makeService()
    agent.failAfter = 1
    await expect(readAll(await service.streamAnalysis(PID))).rejects.toThrow('gemini failed')
    expect(table).toHaveLength(0)
    agent.failAfter = -1
    expect(await readAll(await service.streamAnalysis(PID))).toBe('좋은 포트폴리오')
  })

  it('취소하면 자리를 돌려준다', async () => {
    const stream = await makeService().streamAnalysis(PID)
    const reader = stream.getReader()
    await reader.read()
    await reader.cancel()
    expect(table).toHaveLength(0)
  })

  it('도중에 포트폴리오를 수정해 새 분석이 시작돼도 예전 글로 덮지 않는다', async () => {
    const service = makeService()
    let newSlot: string | null = null
    agent.onChunk = (i) => {
      if (i !== 1) return
      table.length = 0 // 수정이 분석을 지운다
      void claimSlot(PID).then((id) => (newSlot = id))
    }
    await readAll(await service.streamAnalysis(PID))
    expect(newSlot).toBeTruthy()
    expect(table).toEqual([expect.objectContaining({ id: newSlot, content: '' })])
  })
})

describe('일일 상한', () => {
  it('상한 0이면 DB를 거치지 않고 막는다(오늘 행이 없어도)', async () => {
    expect(await takeDailyQuota(0)).toBe(false)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  it('상한에 걸리면 자리를 돌려주고 Gemini를 부르지 않는다', async () => {
    vi.stubEnv('AI_DAILY_LIMIT', '1')
    usage.count = 1
    await expect(makeService().streamAnalysis(PID)).rejects.toThrow(AI_DAILY_LIMIT_REACHED)
    expect(table).toHaveLength(0)
    expect(agent.started).toBe(0)
    expect(usage.count).toBe(1)
  })

  it('상한 직전이면 한 번 통과하고 다음은 막는다', async () => {
    vi.stubEnv('AI_DAILY_LIMIT', '2')
    usage.count = 1
    const service = makeService()
    expect(await readAll(await service.streamAnalysis(PID))).toBe('좋은 포트폴리오')
    expect(usage.count).toBe(2)
    await expect(service.streamAnalysis('p2')).rejects.toThrow(AI_DAILY_LIMIT_REACHED)
  })

  it.each([undefined, '', '-1', '1.5', 'abc'])(
    '설정이 잘못되면(%s) 카운터도 Gemini도 건드리지 않고 자리를 돌려준다',
    async (value) => {
      vi.stubEnv('AI_DAILY_LIMIT', value)
      await expect(makeService().streamAnalysis(PID)).rejects.toThrow('설정 오류')
      expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
      expect(agent.started).toBe(0)
      expect(table).toHaveLength(0)
    },
  )

  it('카운터 DB 오류면 자리를 돌려주고 Gemini를 부르지 않는다', async () => {
    usage.failWith = new Error('db down')
    await expect(makeService().streamAnalysis(PID)).rejects.toThrow('db down')
    expect(agent.started).toBe(0)
    expect(table).toHaveLength(0)
  })

  it('자료 준비가 실패하면 횟수를 쓰지 않는다', async () => {
    const service = makeService()
    ;(service as unknown as { loadContext: () => Promise<object> }).loadContext = async () => {
      throw new Error('context failed')
    }
    await expect(service.streamAnalysis(PID)).rejects.toThrow('context failed')
    expect(usage.count).toBeNull()
    expect(table).toHaveLength(0)
  })

  it('센 뒤 Gemini가 실패해도 횟수는 돌려주지 않는다', async () => {
    agent.failAfter = 1
    await expect(readAll(await makeService().streamAnalysis(PID))).rejects.toThrow('gemini failed')
    expect(usage.count).toBe(1)
    expect(agent.started).toBe(1)
  })
})
