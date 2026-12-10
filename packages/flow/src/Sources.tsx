"use client"

import { useT } from "@docframes/i18n/react"
import type { Source } from "./source"

/** "Source: docs/03-core-flow.md 1.7 · Spark 4.0.0 release notes" */
export function Sources({ sources }: { sources: Source[] | undefined }) {
  const { tr, m } = useT()
  if (!sources?.length) return null
  return (
    <p className="docframes-sources">
      <span>{m("source")}: </span>
      {sources.map((source, i) => (
        <span key={i}>
          {i ? " · " : null}
          {source.href ? (
            <a href={source.href} target="_blank" rel="noreferrer">
              {tr(source.label)}
            </a>
          ) : (
            tr(source.label)
          )}
        </span>
      ))}
    </p>
  )
}
