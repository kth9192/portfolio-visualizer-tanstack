// Home 제목 줄의 게스트 판정과 인사말.
// 이름이 아니라 세션의 isGuest로 판정한다(docs/done.md 「lib 정리·데이터 결함 수정」).
// 세션을 불러오는 동안(user 없음)은 인사말만 보이고 게스트 표시는 하지 않는다
export const titleDisplay = (
  user: { name?: string | null; isGuest?: boolean | null } | null | undefined,
) => {
  const isGuest = user?.isGuest === true
  const name = user && !isGuest ? (user.name ?? '').trim() : ''
  return {
    isGuest,
    greeting: name ? `${name}님, 안녕하세요` : '안녕하세요',
  }
}
