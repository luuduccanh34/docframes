import type { PARCEL_COLORS } from "./schema"

/**
 * The one place where the frame's colours live. Stage and page read it: shapes directly,
 * the page as --lj-* variables set on the root element. `hero` is reserved for the followed parcel.
 */
export const skin = {
  sky: "#dcebe4", ink: "#0f2e27", soft: "#41645a", paper: "#fffdf6", line: "#dfe9e3", chip: "#c6dfd3", press: "#bfe0d0", belt: "#1c5a4b", stripe: "#2b7461",
  hero: "#ff5533", heroDeep: "#c23314", heroTint: "#ffe6df", limit: "#fff0cf",
  shade: "#cfe0d8", roof: "#f0a388", wood: "#e9b988", woodDark: "#cf9560", woodInk: "#8a5423", leaf: "#58ad83", leafDark: "#3d9270",
  bin: "#1f6b58", binDark: "#14493c", out: "#a9b8b1", outDark: "#8b9c94", glass: "#8fd0ee", floor: "#b9d6c8", pad: "#c8ddd3", spot: "#d9eee3", spotInk: "#8fbfab",
  road: "#8fa39a", ghost: "#d3d6cc", grey: "#b9c4bf", dark: "#6d7f78", ok: "#7be0b5", warn: "#ffcf4a", error: "#d8345f", houses: ["#f2d08a", "#a9c4ea", "#f0a388"],
} as const

export const PARCEL: Record<(typeof PARCEL_COLORS)[number], { fill: string; ink: string }> = {
  blue: { fill: "#3f7df6", ink: "#ffffff" }, amber: { fill: "#ffb42b", ink: skin.ink }, pink: { fill: "#ee6a9b", ink: "#ffffff" },
  teal: { fill: "#1c8c86", ink: "#ffffff" }, violet: { fill: "#7a5be0", ink: "#ffffff" }, slate: { fill: "#1c5a4b", ink: "#ffffff" },
}

export const DISPLAY_FONT = '"Bricolage Grotesque Variable"'

export const cssVars = Object.fromEntries(
  (["sky", "ink", "soft", "paper", "line", "chip", "press", "belt", "hero", "heroDeep", "heroTint", "limit", "spotInk"] as const).map((k) => [`--lj-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, skin[k]]),
) as Record<string, string>
