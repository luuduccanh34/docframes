"use client"

import type { ReactNode } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@docframes/ui/components/tooltip"

/** Inline glossary term: dotted underline, definition on hover/focus. */
export function Term({ children, def }: { children: ReactNode; def: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="docframes-term">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>{def}</TooltipContent>
    </Tooltip>
  )
}
