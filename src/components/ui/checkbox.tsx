import * as React from "react"
import { Checkbox } from "radix-ui"

import { cn } from "#/lib/utils.ts"
import { CheckIcon } from "lucide-react"

function CheckboxUI({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof Checkbox.Root>) {
  return (
    <Checkbox.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-input/30 dark:data-[state=checked]:bg-primary",
        className
      )}
      {...props}
    >
      <Checkbox.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current [&>svg]:size-3.5"
      >
        <CheckIcon />
      </Checkbox.Indicator>
    </Checkbox.Root>
  )
}

export { CheckboxUI as Checkbox }
