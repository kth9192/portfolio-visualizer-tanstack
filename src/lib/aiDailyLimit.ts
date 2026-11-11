// AI 분석 서비스 전체 일일 상한. 화면과 서버가 함께 쓴다(오류 식별자)

// 상한에 걸렸을 때 서버가 던지는 오류의 message. 화면은 이 값으로 일일 한도 안내를 고른다
export const AI_DAILY_LIMIT_REACHED = 'AI_DAILY_LIMIT_REACHED'

// AI_DAILY_LIMIT 값을 읽는다. 0 이상 정수만 받는다(0 = 기능 중지).
// 미설정·음수·소수·숫자 아닌 문자열은 null — 설정 오류이므로 호출하는 쪽이 분석을 막는다
export function parseDailyLimit(raw: string | undefined): number | null {
  const text = raw?.trim()
  if (!text || !/^\d+$/.test(text)) return null
  const limit = Number(text)
  return Number.isSafeInteger(limit) ? limit : null
}
