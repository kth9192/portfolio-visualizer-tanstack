// 날짜만 저장하는 DB 열(@db.Date)과 브라우저 로컬 날짜를 오갈 때 쓴다.
// 로컬 자정을 그대로 보내면 UTC로 바뀌며 KST 기준 하루 앞당겨지므로(docs/plan.md 열린 작업 8),
// 보낼 때는 같은 달력 날짜의 UTC 자정으로, 받을 때는 같은 달력 날짜의 로컬 자정으로 바꾼다.

/** 로컬 달력 날짜 → 같은 날짜의 UTC 자정 */
export const toUtcCalendarDate = (date: Date) =>
  new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))

/** UTC 자정으로 저장된 날짜 → 같은 날짜의 로컬 자정 */
export const fromUtcCalendarDate = (date: Date | string) => {
  const value = new Date(date)
  return new Date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
}
