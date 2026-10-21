// hooks/useHorizontalScroll.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { getPageStep, getScrollEdges } from '#/lib/horizontalScroll'

// 가로 캐러셀: 끝 판정과 버튼으로 한 화면씩 넘기기만 맡는다.
// 세로 휠은 페이지 스크롤로 두고(가로 변환 없음), 마우스 드래그는 지원하지 않는다.
// 가로 이동은 Shift+휠·트랙패드·터치·키보드(←/→)의 브라우저 기본 동작에 맡긴다.
// (2026-10-21 확인: 포커스한 목록에서 ←/→ 한 번에 카드 한 장씩 스냅 이동)
export const useHorizontalScroll = (enabled: boolean) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState(false)
  const [right, setRight] = useState(false)

  const update = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const edges = getScrollEdges(el)
    setLeft(edges.canScrollLeft)
    setRight(edges.canScrollRight)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const el = scrollContainerRef.current
    if (!el) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [enabled, update])

  const scrollByPage = useCallback((direction: 'left' | 'right') => {
    const el = scrollContainerRef.current
    if (!el) return
    // 렌더된 카드 폭과 간격을 직접 잰다(sm 경계에서 카드 폭이 바뀐다)
    const items = el.querySelectorAll('li')
    const first = items.item(0) as HTMLLIElement | null
    const second = items.item(1) as HTMLLIElement | null
    const itemWidth = first ? first.offsetWidth : 0
    const gap =
      first && second
        ? second.offsetLeft - first.offsetLeft - first.offsetWidth
        : 0
    const step = getPageStep(el.clientWidth, itemWidth, gap)
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }, [])

  return {
    scrollContainerRef,
    // enabled가 꺼지면 effect 안에서 setState하지 않고 파생값으로 끈다
    canScrollLeft: enabled && left,
    canScrollRight: enabled && right,
    update,
    scrollByPage,
  }
}
