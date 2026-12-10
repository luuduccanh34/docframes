"use client"

import { Check } from "lucide-react"
import { useT } from "@docframes/i18n/react"

const claimKey = {
  measured: "claimMeasured",
  "release-notes": "claimReleaseNotes",
  illustration: "claimIllustration",
  background: "claimBackground",
} as const

export function ClaimTag({ level }: { level: keyof typeof claimKey }) {
  const { m } = useT()
  return (
    <span className="docframes-claim" data-level={level}>
      {level === "measured" ? <Check size={11} strokeWidth={2.5} aria-hidden /> : null}
      {m(claimKey[level])}
    </span>
  )
}
