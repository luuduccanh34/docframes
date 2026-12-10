/**
 * Icon names usable from content data (diagram IR, flows, analogies).
 * Pure data, no React, so validators and the CLI can import it.
 *
 * Two groups:
 * - tech: things inside a system.
 * - life: everyday objects for analogies ("a shuffle is like sorting mail by postcode").
 */
export const techIcons = [
  "server",
  "database",
  "cpu",
  "hard-drive",
  "memory",
  "cloud",
  "network",
  "globe",
  "monitor",
  "smartphone",
  "terminal",
  "code",
  "file-code",
  "file-text",
  "folder",
  "table",
  "layers",
  "workflow",
  "git-branch",
  "split",
  "merge",
  "shuffle",
  "filter",
  "list-ordered",
  "gauge",
  "activity",
  "key",
  "lock",
  "shield",
  "cable",
  "radio",
  "inbox",
  "send",
  "box",
  "boxes",
  "archive",
  "timer",
  "zap",
  "recycle",
  "user",
  "users",
  "book",
  "lightbulb",
  "puzzle",
] as const

export const lifeIcons = [
  "chef-hat",
  "utensils",
  "store",
  "shopping-cart",
  "receipt",
  "warehouse",
  "truck",
  "package",
  "mailbox",
  "mail",
  "factory",
  "hammer",
  "library",
  "train",
  "car",
  "plane",
  "ship",
  "map",
  "signpost",
  "traffic-cone",
  "clock",
  "hourglass",
  "calculator",
  "scale",
  "clipboard",
  "building",
  "landmark",
  "phone",
  "coffee",
  "school",
] as const

export type TechIconName = (typeof techIcons)[number]
export type LifeIconName = (typeof lifeIcons)[number]
export type IconName = TechIconName | LifeIconName

export const iconNames: readonly IconName[] = [...techIcons, ...lifeIcons]

export function isIconName(value: string): value is IconName {
  return (iconNames as readonly string[]).includes(value)
}

/** Default icon per node kind (see @docframes/tokens NODE_KINDS). */
export const kindIcon = {
  client: "monitor",
  service: "server",
  compute: "cpu",
  storage: "database",
  queue: "inbox",
  external: "globe",
  actor: "user",
  concept: "lightbulb",
} as const satisfies Record<string, IconName>
