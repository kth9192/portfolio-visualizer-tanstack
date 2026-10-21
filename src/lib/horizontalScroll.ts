// 가로 캐러셀의 끝 판정과 한 번에 넘기는 양.
// 근거: docs/design-review/m-2/02-designer.md 6·8·9절

// 브라우저가 scrollLeft를 소수로 돌려줘도 끝에서 버튼이 켜져 있지 않도록 1px을 허용한다
export const EDGE_TOLERANCE = 1

export const getScrollEdges = (
  {
    scrollLeft,
    scrollWidth,
    clientWidth,
  }: { scrollLeft: number; scrollWidth: number; clientWidth: number },
  tolerance = EDGE_TOLERANCE,
) => ({
  canScrollLeft: scrollLeft > tolerance,
  canScrollRight: scrollWidth - clientWidth - scrollLeft > tolerance,
})

// 한 화면에 온전히 들어가는 카드 수(최소 1장)만큼 넘긴다. 카드 폭을 못 재면 컨테이너 폭만큼
export const getPageStep = (
  clientWidth: number,
  itemWidth: number,
  gap: number,
) => {
  if (itemWidth <= 0) return clientWidth
  const count = Math.max(
    1,
    Math.floor((clientWidth + gap) / (itemWidth + gap)),
  )
  return count * (itemWidth + gap)
}
