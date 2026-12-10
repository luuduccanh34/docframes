"use client"

import { useId, useState, type ReactNode } from "react"
import { Check, X } from "lucide-react"
import { useT } from "@docframes/i18n/react"
import { Button } from "@docframes/ui/components/button"
import { cn } from "@docframes/ui/lib/utils"

export type QuizProps = {
  question: ReactNode
  options: ReactNode[]
  /** Index of the correct option. */
  answer: number
  /** Why the answer is right. Shown after checking, whatever was picked. */
  explanation?: ReactNode
  className?: string
}

/** One question, one answer, an explanation. A check for understanding, not a test. */
export function Quiz({ question, options, answer, explanation, className }: QuizProps) {
  const { m } = useT()
  const name = useId()
  const [picked, setPicked] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const correct = picked === answer

  return (
    <fieldset className={cn("docframes-quiz", className)}>
      <legend className="docframes-quiz__q">{question}</legend>
      <div className="docframes-quiz__options">
        {options.map((option, i) => {
          const state = !checked ? undefined : i === answer ? "correct" : i === picked ? "wrong" : undefined
          return (
            <label key={i} className="docframes-quiz__option" data-state={state} data-picked={picked === i || undefined}>
              <input
                type="radio"
                name={name}
                checked={picked === i}
                onChange={() => {
                  setPicked(i)
                  setChecked(false)
                }}
              />
              <span className="flex-1">{option}</span>
              {state === "correct" ? <Check size={15} aria-hidden /> : null}
              {state === "wrong" ? <X size={15} aria-hidden /> : null}
            </label>
          )
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button size="sm" variant="outline" disabled={picked === null} onClick={() => setChecked(true)}>
          {m("check")}
        </Button>
        {checked ? (
          <p role="status" className={correct ? "text-sm text-success" : "text-sm text-danger"}>
            {correct ? m("correct") : m("incorrect")}
          </p>
        ) : null}
      </div>
      {checked && explanation ? <div className="docframes-quiz__explain">{explanation}</div> : null}
    </fieldset>
  )
}
