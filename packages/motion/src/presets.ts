import type { Transition, Variants } from "motion/react"
import { duration, ease } from "@docframes/tokens"

/** Implementations of the catalog entries (see catalog.ts). Keep the numbers in sync. */

export const transition = {
  fast: { duration: duration.fast, ease: ease.standard },
  base: { duration: duration.base, ease: ease.standard },
  exit: { duration: duration.instant, ease: ease.exit },
  spring: { type: "spring", stiffness: 380, damping: 34 },
} satisfies Record<string, Transition>

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.fast },
}

export const riseIn: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: transition.base },
}

export const staggerList: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
}

/** step-swap: pass `custom={direction}` (1 forward, -1 back) to the motion element. */
export const stepSwap: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: 12 * dir }),
  center: { opacity: 1, x: 0, transition: transition.fast },
  exit: (dir: number) => ({ opacity: 0, x: -12 * dir, transition: transition.exit }),
}

export const calloutPop: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: transition.fast },
}

export const DIM_OPACITY = 0.32
export const PACKET_SECONDS = 1.4
