/** Node kinds shared by diagrams, icons and legends. Order = legend order. */
export const NODE_KINDS = [
  "client",
  "service",
  "compute",
  "storage",
  "queue",
  "external",
  "actor",
  "concept",
] as const
export type NodeKind = (typeof NODE_KINDS)[number]

/** CSS variable pair for a node kind. Use these instead of raw colors. */
export function kindColors(kind: NodeKind) {
  return {
    tint: `var(--kind-${kind}-tint)`,
    ink: `var(--kind-${kind}-ink)`,
  } as const
}

/** Confidence levels for technical claims (inherited from the spark repo convention). */
export const CLAIM_LEVELS = ["measured", "release-notes", "illustration", "background"] as const
export type ClaimLevel = (typeof CLAIM_LEVELS)[number]

/** Motion durations in seconds, mirrored from theme.css for use in Motion (JS) transitions. */
export const duration = {
  instant: 0.12,
  fast: 0.2,
  base: 0.32,
  slow: 0.5,
} as const

export const ease = {
  standard: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>
