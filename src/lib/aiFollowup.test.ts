import { describe, expect, it } from 'vitest'
import { QUESTION_MAX_LENGTH, parseFollowups, questionSchema } from './aiFollowup'

describe('questionSchema', () => {
  it('앞뒤 공백을 빼고 1~QUESTION_MAX_LENGTH자만 받는다', () => {
    expect(questionSchema.parse('  채권을 늘리면?  ')).toBe('채권을 늘리면?')
    expect(questionSchema.safeParse('   ').success).toBe(false)
    expect(questionSchema.safeParse('가'.repeat(QUESTION_MAX_LENGTH)).success).toBe(true)
    expect(questionSchema.safeParse('가'.repeat(QUESTION_MAX_LENGTH + 1)).success).toBe(false)
  })
})

describe('parseFollowups', () => {
  it('질문·답·시각 목록을 읽는다', () => {
    const item = { question: 'q', answer: 'a', at: '2026-11-18T00:00:00.000Z' }
    expect(parseFollowups([item])).toEqual([item])
  })

  it('형식이 어긋나면 빈 목록', () => {
    expect(parseFollowups(null)).toEqual([])
    expect(parseFollowups([{ question: 'q' }])).toEqual([])
  })
})
