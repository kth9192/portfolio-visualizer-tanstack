import z from 'zod'

// AI 분석 후속 질문 규칙. 화면과 서버가 함께 쓴다

// 분석 하나당 받을 수 있는 질문 수
export const FOLLOWUP_LIMIT = 5

// 질문 길이(공백을 뺀 글자 수)
export const QUESTION_MAX_LENGTH = 300

// 질문을 받을 수 없을 때(분석 없음·질문을 다 씀·다른 질문에 답하는 중) 서버가 던지는 오류의 message
export const FOLLOWUP_UNAVAILABLE = 'FOLLOWUP_UNAVAILABLE'

export const questionSchema = z.string().trim().min(1).max(QUESTION_MAX_LENGTH)

const followupSchema = z.object({
  question: z.string(),
  answer: z.string(),
  // ISO 시각
  at: z.string(),
})

export type Followup = z.infer<typeof followupSchema>

// DB의 followups(jsonb)를 읽는다. 형식이 어긋나면 빈 목록(화면을 깨뜨리지 않는다)
export function parseFollowups(raw: unknown): Followup[] {
  const result = z.array(followupSchema).safeParse(raw)
  return result.success ? result.data : []
}
