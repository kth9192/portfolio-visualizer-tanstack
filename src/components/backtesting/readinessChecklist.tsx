import { Check, Circle } from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import type { ReadinessItem, ReadinessKey } from './backtestingReadinessModel'

// 실행 전 확인 목록. 충족은 체크, 미충족은 빈 원이고 상태는 글자(sr-only)로도 전한다.
// 미충족은 회색이고, 사용자가 만진 뒤 틀린 줄만 빨강이다(docs/design/backtesting.md H-2)
function ReadinessChecklist({
  items,
  invalidKeys,
}: {
  items: ReadinessItem[]
  invalidKeys: ReadonlySet<ReadinessKey>
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 id="readiness-title" className="text-sm font-medium text-foreground">
        실행 전 확인
      </h3>
      <ul aria-labelledby="readiness-title" className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li
            key={item.key}
            className={twMerge(
              'flex items-center gap-2 text-sm',
              item.met
                ? 'text-foreground'
                : invalidKeys.has(item.key)
                  ? 'text-red-700'
                  : 'text-muted-foreground',
            )}
          >
            {item.met ? (
              <Check aria-hidden className="size-4 shrink-0 text-primary" />
            ) : (
              <Circle aria-hidden className="size-4 shrink-0" />
            )}
            <span className="sr-only">{item.met ? '완료: ' : '필요: '}</span>
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ReadinessChecklist
