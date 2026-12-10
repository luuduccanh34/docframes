"use client"

import { useState, type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@docframes/ui/components/collapsible"
import { cn } from "@docframes/ui/lib/utils"

export type ExpandableProps = {
  title: ReactNode
  /** Small tag on the right, e.g. "deep dive", "internals". */
  tag?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

/** Optional depth: the main path stays readable, details open in place. */
export function Expandable({ title, tag, defaultOpen = false, children, className }: ExpandableProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible open={open} onOpenChange={setOpen} className={cn("docframes-expandable", className)}>
      <CollapsibleTrigger className="docframes-expandable__trigger">
        <ChevronRight size={16} className="docframes-expandable__chevron" data-open={open || undefined} aria-hidden />
        <span className="flex-1 text-left">{title}</span>
        {tag ? <span className="docframes-expandable__tag">{tag}</span> : null}
      </CollapsibleTrigger>
      <CollapsibleContent className="docframes-expandable__content">
        <div className="docframes-expandable__inner">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}
