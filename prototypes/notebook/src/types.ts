export type At = readonly [number, number]
export type Role = "chief" | "worker" | "desks" | "boss"
export type Claim = "measured" | "release-notes" | "illustration" | "background"

/** Things that stand on the page in the story. Positions: x -5..5 (spine at 0), z -3.2..3.2 (front is +). */
export type Prop =
  | { is: "shop"; at: At; size?: number; name?: string }
  | { is: "person"; at: At; role: Role; hold?: "sheet" | "hero" | "board"; name?: string; gone?: boolean }
  | { is: "desk"; at: At; size?: number; sheets?: number; hero?: boolean }
  | { is: "crate"; at: At; high?: number; hero?: boolean; name?: string }
  | { is: "bin"; at: At; name: string }
  | { is: "sheet"; at: At; hero?: boolean; size?: number }
  | { is: "board"; at: At; lines: string[]; wide?: number }
  | { is: "label"; at: At; name: string }
  | { is: "fly"; from: At; to: At; hero?: boolean }

export type StoryPage = { say: string; alt: string; scene: Prop[]; /** How big people and things are; 1.25 when left out. */ size?: number; rename?: { old: string; real: string }[]; breaks?: string }

export type Chapter = { id: string; title: string; asks: string; minutes: number; summary: string; color: string; before?: string }

export type Look = "screen" | "planner" | "tower" | "machine" | "drums" | "plain"
export type Part = { id: string; name: string; u: number; v: number; look: Look; side: "left" | "right"; what: string; role: string; not: string; inside?: string }
export type Drawing = { id: string; title: string; layers: { name: string; parts: Part[] }[]; links: { from: string; to: string; text: string; both?: boolean }[] }
