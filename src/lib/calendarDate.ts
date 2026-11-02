// 날짜만 저장하는 DB 열(@db.Date)과 브라우저 로컬 날짜를 오갈 때 쓴다.
// 로컬 자정을 그대로 보내면 UTC로 바뀌며 KST 기준 하루 앞당겨지므로(docs/research.md 「DB」),
// 보낼 때는 같은 달력 날짜의 UTC 자정으로, 받을 때는 같은 달력 날짜의 로컬 자정으로 바꾼다.

/** 로컬 달력 날짜 → 같은 날짜의 UTC 자정 */
export const toUtcCalendarDate = (date: Date) =>
  new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))

/** UTC 자정으로 저장된 날짜 → 같은 날짜의 로컬 자정 */
export const fromUtcCalendarDate = (date: Date | string) => {
  const value = new Date(date)
  return new Date(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate(),
  )
}

/** UTC 자정 달력 날짜 → 'YYYY-MM'. 서버 시간대와 무관하다 */
export const utcYearMonth = (date: Date | string) =>
  new Date(date).toISOString().slice(0, 7)

/** 조회한 포트폴리오의 시작·종료일을 로컬 달력 날짜로 바꾼다(단건·목록 조회 공용) */
export const withLocalSettingDates = <
  T extends { setting: { startDate: Date | string; endDate: Date | string } },
>(
  portfolio: T,
): T => ({
  ...portfolio,
  setting: {
    ...portfolio.setting,
    startDate: fromUtcCalendarDate(portfolio.setting.startDate),
    endDate: fromUtcCalendarDate(portfolio.setting.endDate),
  },
})

// 가장 앞선 시간대(UTC+14). 서버는 사용자 시간대를 모르므로 이 기준으로 「지난달」을 넉넉하게 잡는다
const MAX_UTC_OFFSET_MS = 14 * 60 * 60 * 1000

/**
 * 저장할 수 있는 마지막 종료 월('YYYY-MM'). 마감 전인 이번 달은 연 환산 지표를 왜곡해 막는다
 * (docs/research.md 「계산 정의」). UTC로 자르면 KST 월초 9시간 동안 지난달이 「이번 달」로 거부되므로
 * 가장 앞선 시간대의 지난달을 쓴다
 */
export const latestClosedYearMonth = (now: Date = new Date()) => {
  const ahead = new Date(now.getTime() + MAX_UTC_OFFSET_MS)
  return new Date(Date.UTC(ahead.getUTCFullYear(), ahead.getUTCMonth() - 1, 1))
    .toISOString()
    .slice(0, 7)
}
