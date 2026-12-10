"use client"

import { MotionConfig } from "motion/react"
import { useSyncExternalStore, type ReactNode } from "react"

export * from "./presets"
export { motionCatalog, getMotion, type MotionEntry, type MotionSlug } from "./catalog"

/**
 * Wrap the app once. reducedMotion="user" turns off transform/layout animation
 * for users who ask for it, keeping opacity and color.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Same on the server and the first client render, so it is safe to render from. */
export const usePrefersReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)")
