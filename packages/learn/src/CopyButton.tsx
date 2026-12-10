"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { useT } from "@docframes/i18n/react"

export function CopyButton({ text }: { text: string }) {
  const { m } = useT()
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="docframes-codeblock__copy"
      aria-label={copied ? m("copied") : m("copy")}
      title={copied ? m("copied") : m("copy")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  )
}
