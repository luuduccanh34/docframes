import type { ReactNode } from "react"
import { AlertTriangle, Info, Lightbulb, OctagonAlert } from "lucide-react"
import { cn } from "@docframes/ui/lib/utils"

const variants = {
  note: { icon: Info, label: "Note" },
  tip: { icon: Lightbulb, label: "Tip" },
  warning: { icon: AlertTriangle, label: "Warning" },
  pitfall: { icon: OctagonAlert, label: "Pitfall" },
} as const

export type CalloutProps = {
  variant?: keyof typeof variants
  title?: ReactNode
  children: ReactNode
  className?: string
}

/** A side remark. Use sparingly: at most one or two per section. */
export function Callout({ variant = "note", title, children, className }: CalloutProps) {
  const { icon: IconCmp, label } = variants[variant]
  return (
    <aside className={cn("docframes-callout", className)} data-variant={variant} aria-label={typeof title === "string" ? title : label}>
      <IconCmp className="docframes-callout__icon" size={16} aria-hidden />
      <div className="min-w-0">
        {title ? <p className="docframes-callout__title">{title}</p> : null}
        <div className="docframes-callout__body">{children}</div>
      </div>
    </aside>
  )
}
