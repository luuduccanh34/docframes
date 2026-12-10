import { Icon, kindIcon, lifeIcons, techIcons } from "@docframes/icons"
import { motionCatalog } from "@docframes/motion/catalog"
import { NODE_KINDS } from "@docframes/tokens"

/** Docs-only components that render Docframes's catalogs from their source data. */

export function MotionCatalog() {
  return (
    <div className="docframes-compare">
      <table>
        <thead>
          <tr>
            <th scope="col">Motion</th>
            <th scope="col">Meaning</th>
            <th scope="col">Spec</th>
            <th scope="col">Reduced motion</th>
          </tr>
        </thead>
        <tbody>
          {motionCatalog.map((m) => (
            <tr key={m.id}>
              <th scope="row">
                <code className="font-mono text-xs">{m.slug}</code>
                <span className="docframes-compare__note">
                  {m.id} · {m.use}
                </span>
              </th>
              <td>{m.meaning}</td>
              <td className="font-mono text-xs leading-5">
                {m.spec.map((s, i) => (
                  <span key={i} className="block">
                    {s}
                  </span>
                ))}
              </td>
              <td className="text-muted-foreground">{m.reduced}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function IconGrid({ names }: { names: readonly string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4 lg:grid-cols-6">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-2 bg-surface px-3 py-2.5">
          <Icon name={name as Parameters<typeof Icon>[0]["name"]} size={16} className="text-muted-foreground" />
          <code className="truncate font-mono text-xs">{name}</code>
        </li>
      ))}
    </ul>
  )
}

export function IconGallery({ group }: { group: "tech" | "life" }) {
  return <IconGrid names={group === "tech" ? techIcons : lifeIcons} />
}

export function NodeKinds() {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {NODE_KINDS.map((kind) => (
        <li
          key={kind}
          className="flex items-center gap-3 rounded-md border px-3 py-2"
          style={{ background: `var(--kind-${kind}-tint)`, borderColor: `color-mix(in oklch, var(--kind-${kind}-ink) 45%, transparent)` }}
        >
          <span className="grid size-8 place-items-center rounded-sm bg-surface" style={{ color: `var(--kind-${kind}-ink)` }}>
            <Icon name={kindIcon[kind]} size={17} />
          </span>
          <span className="flex flex-col leading-tight">
            <code className="font-mono text-[13px] font-semibold">{kind}</code>
            <span className="font-mono text-[11px] text-muted-foreground">icon: {kindIcon[kind]}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

const swatches = [
  ["background", "--background"],
  ["surface", "--surface"],
  ["sunken", "--surface-sunken"],
  ["foreground", "--foreground"],
  ["muted", "--muted-foreground"],
  ["border", "--border-strong"],
  ["accent", "--accent-strong"],
  ["accent soft", "--accent-soft"],
  ["code", "--code-background"],
  ["success", "--success"],
  ["warning", "--warning"],
  ["danger", "--danger"],
] as const

export function TokenSwatches() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {swatches.map(([name, token]) => (
        <li key={token} className="overflow-hidden rounded-md border border-border">
          <span className="block h-12 border-b border-border" style={{ background: `var(${token})` }} />
          <span className="flex flex-col px-2.5 py-1.5">
            <span className="text-xs font-medium">{name}</span>
            <code className="font-mono text-[11px] text-muted-foreground">{token}</code>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function TypeScale() {
  const steps = [
    ["text-2xl", "Tiêu đề trang · Page title"],
    ["text-xl", "Mục lớn · Section"],
    ["text-lg", "Mục nhỏ, lead · Subsection, lead"],
    ["text-base", "Nội dung bài viết · Body text"],
    ["text-sm", "Giao diện, chú thích · UI, captions"],
    ["text-xs", "Nhãn phụ · Meta labels"],
  ] as const
  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {steps.map(([cls, label]) => (
        <li key={cls} className="flex items-baseline gap-4 px-4 py-2.5">
          <code className="w-20 shrink-0 font-mono text-xs text-muted-foreground">{cls}</code>
          <span className={cls}>{label}</span>
        </li>
      ))}
    </ul>
  )
}
