import React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { cn } from '#/lib/utils'

interface CustomTooltipProps {
  children: React.ReactNode
  content: React.ReactNode
  triggerClass?: string
  contentClass?: string
  disable?: boolean
  // 키보드로 포커스해 열 수 있게 한다(아이콘처럼 텍스트가 없는 트리거는 triggerLabel로 이름을 준다)
  focusable?: boolean
  triggerLabel?: string
}

function CustomTooltip({
  children: trigger,
  content,
  triggerClass,
  contentClass,
  disable,
  focusable = false,
  triggerLabel,
}: CustomTooltipProps) {
  if (disable) {
    return <>{trigger}</>
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={focusable ? 0 : undefined}
          aria-label={triggerLabel}
          className={cn(
            'cursor-pointer w-fit max-w-full truncate inline-flex',
            focusable &&
              'rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
            triggerClass,
          )}
        >
          {trigger}
        </span>
      </TooltipTrigger>
      <TooltipContent className={cn('', contentClass)}>
        <div>{content}</div>
      </TooltipContent>
    </Tooltip>
  )
}

export default CustomTooltip
