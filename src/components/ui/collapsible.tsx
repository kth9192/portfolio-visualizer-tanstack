import * as React from "react"
import { Collapsible } from "radix-ui"

function CollapsibleRoot({ ...props }: React.ComponentPropsWithoutRef<typeof Collapsible.Root>) {
  return <Collapsible.Root data-slot="collapsible" {...props} />
}

function CollapsibleTrigger({ ...props }: React.ComponentPropsWithoutRef<typeof Collapsible.Trigger>) {
  return <Collapsible.Trigger data-slot="collapsible-trigger" {...props} />
}

function CollapsibleContent({ ...props }: React.ComponentPropsWithoutRef<typeof Collapsible.Content>) {
  return <Collapsible.Content data-slot="collapsible-content" {...props} />
}

export {
  CollapsibleRoot as Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
}
