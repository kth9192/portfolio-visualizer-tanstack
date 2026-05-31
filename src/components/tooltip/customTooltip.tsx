import React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { cn } from '#/lib/utils'

interface CustomTooltipProps {
  children: React.ReactNode
  content: React.ReactNode
  triggerClass?: string
  contentClass?: string
  disable?: boolean
}

function CustomTooltip({
  children: trigger,
  content,
  triggerClass,
  contentClass,
  disable,
}: CustomTooltipProps) {
  if (disable) {
    return <>{trigger}</>
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('cursor-pointer w-fit max-w-full truncate inline-flex', triggerClass)}>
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
