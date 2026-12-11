"use client"

import { Fragment, type CSSProperties } from "react"
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react"
import { Check } from "lucide-react"
import { Icon, iconForKind } from "@docframes/icons"
import { t, type Locale } from "@docframes/i18n"
import type { DiagramGroup, DiagramNode, DiagramState } from "./schema"
import type { ElementStatus } from "./resolve"

export type DocframesNodeData = {
  node: DiagramNode
  status: ElementStatus
  say: DiagramState["say"]
  locale: Locale
  interactive: boolean
  selected: boolean
}
export type DocframesFlowNode = Node<DocframesNodeData, "docframes">

export type GroupNodeData = { group: DiagramGroup; status: ElementStatus; locale: Locale }
export type GroupFlowNode = Node<GroupNodeData, "docframesGroup">

const sides = [
  ["top", Position.Top],
  ["right", Position.Right],
  ["bottom", Position.Bottom],
  ["left", Position.Left],
] as const

function Handles() {
  return (
    <>
      {sides.map(([id, position]) => (
        // no wrapper element: even an empty one takes a flex gap from the text
        <Fragment key={id}>
          <Handle id={`s-${id}`} type="source" position={position} isConnectable={false} />
          <Handle id={`t-${id}`} type="target" position={position} isConnectable={false} />
        </Fragment>
      ))}
    </>
  )
}

export function DocframesNode({ data }: NodeProps<DocframesFlowNode>) {
  const { node, status, say, locale, interactive, selected } = data
  const label = t(node.label, locale)
  const sublabel = t(node.sublabel, locale)
  return (
    <div
      className="docframes-node"
      data-kind={node.kind}
      data-status={status}
      data-emphasis={node.emphasis || undefined}
      data-interactive={interactive || undefined}
      data-selected={selected || undefined}
      style={{ "--kind-tint": `var(--kind-${node.kind}-tint)`, "--kind-ink": `var(--kind-${node.kind}-ink)` } as CSSProperties}
    >
      <Handles />
      <span className="docframes-node__icon">
        <Icon name={node.icon ?? iconForKind(node.kind)} size={18} />
      </span>
      <span className="docframes-node__text">
        <span className="docframes-node__label">{label}</span>
        {sublabel ? <span className="docframes-node__sublabel">{sublabel}</span> : null}
      </span>
      {status === "found" ? (
        <span className="docframes-node__found" aria-label="done">
          <Check size={12} strokeWidth={2.5} />
        </span>
      ) : null}
      {status === "lit" ? <span className="docframes-node__pulse" aria-hidden /> : null}
      {say?.length ? (
        <span className="docframes-say" role="note">
          {say.map((s, i) => (
            <span key={i}>{t(s.text, locale)}</span>
          ))}
        </span>
      ) : null}
    </div>
  )
}

export function GroupNode({ data }: NodeProps<GroupFlowNode>) {
  return (
    <div className="docframes-group" data-variant={data.group.variant} data-status={data.status}>
      <span className="docframes-group__label">{t(data.group.label, data.locale)}</span>
    </div>
  )
}

export const nodeTypes = { docframes: DocframesNode, docframesGroup: GroupNode }
