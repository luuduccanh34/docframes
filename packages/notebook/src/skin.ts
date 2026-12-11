import type { BOOK_COLORS, ChapterPart, ROLES, SLIP_COLORS } from "./schema"

/**
 * The one place where the notebook's colours live. The page reads them as --ln-* variables,
 * the 3D book reads them directly. `hero` is reserved for the thing the reader follows.
 */
const shared = {
  light: { paper: "#fffdf6", paperEdge: "#f3eee0", coverInk: "#fffdf6", hero: "#ff5533", heroDeep: "#bb3010", heroTint: "#ffe9e2", onHero: "#2a0d05", wood: "#d39a5f", woodDark: "#8a5a30", slip: "#ffffff", slipLine: "#b9c4bf", idle: "#a3b5ac" },
  dark: { coverInk: "#fffdf6", hero: "#ff6d4d", heroDeep: "#ff9b82", heroTint: "#47291f", onHero: "#2a0d05", wood: "#b98450", woodDark: "#6d4625", slip: "#eef0e6", slipLine: "#8ba398", idle: "#71857b" },
}
const book = <L, D>(light: L, dark: D) => ({ light: { ...shared.light, ...light }, dark: { ...shared.dark, ...dark } })
export const skins = {
  green: book(
    { bg: "#dfebe4", ink: "#0f2e27", soft: "#45665c", line: "#dde7e0", fill: "#edf4ef", press: "#d3e6db", cover: "#1f6b58" },
    { bg: "#13201c", paper: "#1d2c27", paperEdge: "#2a3b35", ink: "#eaf2ec", soft: "#a9c0b5", line: "#33473f", fill: "#26372f", press: "#35493f", cover: "#2a7a65" },
  ),
  blue: book(
    { bg: "#dfe7f0", ink: "#14263d", soft: "#4a5d75", line: "#dde4ec", fill: "#eef2f7", press: "#d5e0ec", cover: "#2b5a8c" },
    { bg: "#131b26", paper: "#1c2735", paperEdge: "#2a3747", ink: "#eaf0f7", soft: "#a8b8ca", line: "#33435a", fill: "#263444", press: "#35475b", cover: "#3a6da3" },
  ),
  plum: book(
    { bg: "#ece4ec", ink: "#331f35", soft: "#6a536c", line: "#e8dee8", fill: "#f5eff5", press: "#e6d6e6", cover: "#71406f" },
    { bg: "#1d151e", paper: "#2a202b", paperEdge: "#3a2d3b", ink: "#f3ebf3", soft: "#c2b0c3", line: "#463747", fill: "#352a36", press: "#47384a", cover: "#8a5587" },
  ),
}
export type Tone = (typeof skins)["green"]["light"]
export const toneOf = (color: (typeof BOOK_COLORS)[number], dark: boolean): Tone => skins[color][dark ? "dark" : "light"]
export const isDark = () => document.documentElement.classList.contains("dark")

export const TAB: Record<ChapterPart, string> = { intro: "#f0a388", overview: "#f2d08a", architecture: "#a9c4ea", "data-flow": "#9fd3bb", example: "#e3b5cf", versions: "#c9c2ea", deeper: "#d6d2c4" }
export const COAT: Record<(typeof ROLES)[number], string> = { chief: "#1f6b58", worker: "#3f7df6", helper: "#7a5be0", boss: "#24443a" }
export const HAIR: Record<(typeof ROLES)[number], string> = { chief: "#9aa8a1", worker: "#3a2a20", helper: "#5a3a22", boss: "#20302b" }
export const SLIP: Record<(typeof SLIP_COLORS)[number], string> = { blue: "#c3d8f9", amber: "#fadf9f", pink: "#f6c8dc", teal: "#b5dfcf" }

/** Colours of solid things. They are the same in both themes, like real objects. */
export const solid = {
  ink: "#0f2e27", tabInk: "#16302a", white: "#ffffff", paper: "#fffdf6", paperShade: "#f1ecdf", grey: "#b9c4bf", chip: "#c6dfd3", hero: "#ff5533", face: "#f0c7a2",
  crate: "#d39a5f", crateSide: "#bd8449", crateIn: "#a8733f", crateDark: "#8a5a30", desk: "#e9b988", deskLeg: "#cf9560",
  green: "#1f6b58", greenDark: "#14493c", roof: "#f0a388", glass: "#8fd0ee", amber: "#ffb42b",
} as const

export const DISPLAY = '"Bricolage Grotesque Variable"'

const dash = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
/**
 * Both themes as --ln-day-* and --ln-night-*; styles.css picks one for each --ln-* name.
 * Not light-dark(): Safari before 17.5 drops it, and then every shape turns black.
 */
export const cssVars = (color: (typeof BOOK_COLORS)[number]): Record<string, string> => {
  const both = Object.entries(skins[color]).flatMap(([theme, tone]) => Object.entries(tone).map(([k, v]) => [`--ln-${theme === "dark" ? "night" : "day"}-${dash(k)}`, v]))
  return {
    ...Object.fromEntries(both),
    "--ln-orange": solid.hero, "--ln-white": solid.white, "--ln-amber": solid.amber, "--ln-face": solid.face, "--ln-dark-ink": solid.tabInk,
  }
}
