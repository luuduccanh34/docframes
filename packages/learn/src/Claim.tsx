"use client"

import type { ReactNode } from "react"
import type { ClaimLevel } from "@docframes/tokens"
import { ClaimTag } from "@docframes/flow"

/**
 * Tag a technical statement with how we know it:
 * measured (lab), release-notes, illustration (made-up example), background (general knowledge).
 * Give measured and release-notes claims a source (and href when it is a web page).
 * With children, wraps the statement; without, renders just the tag.
 */
export function Claim({ level, source, href, children }: { level: ClaimLevel; source?: string; href?: string; children?: ReactNode }) {
  if (!children && !source) return <ClaimTag level={level} />
  const origin = source ? (
    <span className="docframes-claim-source">
      {" "}
      {href ? (
        <a href={href} target="_blank" rel="noreferrer">
          {source}
        </a>
      ) : (
        source
      )}
    </span>
  ) : null
  return (
    <span className="docframes-claim-wrap">
      {children ? <>{children} </> : null}
      <ClaimTag level={level} />
      {origin}
    </span>
  )
}
