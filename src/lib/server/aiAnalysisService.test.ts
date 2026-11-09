import { beforeEach, describe, expect, it, vi } from 'vitest'

interface Row {
  id: string
  portfolio_id: string
  content: string
  model: string
  updated_at: Date
}

// portfolio_ai_analyses 한 테이블만 흉내 낸다(portfolio_id unique)
const { table, fakePrisma, agent } = vi.hoisted(() => {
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
  const agentState = { chunks: [] as string[], failAfter: -1, onChunk: (_i: number) => {} }
  return { table: rows, fakePrisma: client, agent: agentState }
})

vi.mock('#/lib/prisma', () => ({ prisma: fakePrisma }))
vi.mock('#/lib/ai/portfolioAgent', () => ({
  async *analyzePortfolioStream() {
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

const { AiAnalysisService, claimSlot } = await import('./aiAnalysisService.server')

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
  // buildContext는 DB 여러 곳을 읽는다. 자리 잡기만 보려고 비운다
  ;(service as unknown as { buildContext: () => Promise<object> }).buildContext = async () => ({})
  return service
}

beforeEach(() => {
  table.length = 0
  agent.chunks = ['좋은 ', '포트폴리오']
  agent.failAfter = -1
  agent.onChunk = () => {}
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
