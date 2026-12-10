import type { ReactNode } from "react"
import { cn } from "@docframes/ui/lib/utils"

/**
 * Static numbered sequence for prose (no diagram). For anything with a diagram, use StepPlayer.
 * Usage: <Steps><Step title="…">…</Step></Steps>
 */
export function Steps({ children, className }: { children: ReactNode; className?: string }) {
  return <ol className={cn("docframes-steps", className)}>{children}</ol>
}

export function Step({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li className="docframes-steps__item">
      <p className="docframes-steps__title">{title}</p>
      {children ? <div className="docframes-steps__body">{children}</div> : null}
    </li>
  )
}
