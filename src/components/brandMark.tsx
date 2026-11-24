import { twMerge } from 'tailwind-merge'

// 파비콘(public/favicon.svg)과 같은 마크. 바탕은 다크에서도 브랜드색이 유지되는 chart-1
// (다크에서는 primary가 흰색), 선은 부모 글자색(currentColor)을 따른다
export default function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className={twMerge('size-8 shrink-0', className)}
    >
      <rect width="32" height="32" rx="7" className="fill-chart-1" />
      <polyline
        points="6.5,22 12.5,15.5 17.5,19 25,10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="10" r="2.2" fill="currentColor" />
    </svg>
  )
}
