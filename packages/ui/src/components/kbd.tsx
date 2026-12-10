import * as React from "react"
import { cn } from "../lib/utils"

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-border bg-sunken px-1 font-mono text-[0.7rem] text-muted-foreground",
        className,
      )}
      {...props}
    />
  )
}

export { Kbd }
