"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeMouseHandler,
} from "@xyflow/react"
import { AnimatePresence, motion } from "motion/react"
import { ChevronRight, Maximize2, Minimize2, Pause, Play, Scan, X } from "lucide-react"
import { Icon, iconForKind } from "@docframes/icons"
import { NODE_KINDS } from "@docframes/tokens"
import { useT } from "@docframes/i18n/react"
import { fadeIn, transition, useMediaQuery, usePrefersReducedMotion } from "@docframes/motion"
import { cn } from "@docframes/ui/lib/utils"
import { edgeId, type Diagram as DiagramIR, type DiagramNode, type DiagramState } from "./schema"
import { computeLayout, edgeSides, type Layout } from "./layout"

function boundsOf(layout: Layout) {
  const boxes = [...Object.values(layout.nodes), ...Object.values(layout.groups)]
  if (!boxes.length) return { w: 1, h: 1 }
  const minX = Math.min(...boxes.map((b) => b.x))
  const minY = Math.min(...boxes.map((b) => b.y))
  const maxX = Math.max(...boxes.map((b) => b.x + b.w))
  const maxY = Math.max(...boxes.map((b) => b.y + b.h))
  return { w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
}
import { movingEdges, resolveState } from "./resolve"
import { nodeTypes, type GroupFlowNode, type DocframesFlowNode } from "./nodes"
import { EdgeMarkers, edgeTypes, type DocframesFlowEdge } from "./edges"

/**
 * What the reader can do with the diagram itself. Independent of motion.
 * - full: click nodes, drag to pan, pinch to zoom, expand.
 * - inspect: click nodes and expand, but the picture never moves.
 * - none: look only.
 */
export type DiagramInteraction = "full" | "inspect" | "none"

const COARSE_POINTER = "(pointer: coarse)"

export type DiagramProps = {
  diagram: DiagramIR
  /** Visual state for the current lesson step. */
  state?: DiagramState
  /** Looks up diagrams for node drilldowns. */
  resolve?: (id: string) => DiagramIR | undefined
  /** Rendered content pages by slug, for nodes with `docs`. A node whose page is here opens it in a panel on the right. */
  docs?: Record<string, DiagramDocsPage>
  /** Default "full". */
  interaction?: DiagramInteraction
  /**
   * "live" animates packets; "still" shows direction only.
   * Omit to let the reader switch: it starts live, or still for reduced-motion users.
   * Set without onModeChange to fix it, which also removes the controls.
   */
  mode?: "still" | "live"
  onModeChange?: (mode: "still" | "live") => void
  /** Keep the motion controls on screen even when the current state moves nothing. StepPlayer sets it. */
  keepMotionControls?: boolean
  /** Canvas height in px. Omit to size from the diagram's aspect ratio (280-560px). */
  height?: number
  /** Show the title row. Off when embedded in a StepPlayer that has its own heading. */
  showTitle?: boolean
  showLegend?: boolean
  className?: string
}

/** A content page, already rendered, that documents a node. */
export type DiagramDocsPage = { title: string; description?: string; body: ReactNode }

export function Diagram(props: DiagramProps) {
  return (
    <ReactFlowProvider>
      <DiagramInner {...props} />
    </ReactFlowProvider>
  )
}

function DiagramInner({
  diagram: root,
  state,
  resolve,
  docs = {},
  interaction = "full",
  mode: modeProp,
  onModeChange,
  keepMotionControls = false,
  height,
  showTitle = true,
  showLegend = true,
  className,
}: DiagramProps) {
  const { tr, m, locale } = useT()
  const reduced = usePrefersReducedMotion()
  const markerId = `docframes-m${useId().replace(/:/g, "")}`
  const { fitView } = useReactFlow()

  const [stack, setStack] = useState<DiagramIR[]>([])
  const diagram = stack[stack.length - 1] ?? root
  const activeState = stack.length ? undefined : state

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const openedByKeyboard = useRef(false)
  const canInspect = interaction !== "none"
  const [innerMode, setInnerMode] = useState<"still" | "live" | null>(null)
  const [paused, setPaused] = useState(false)
  const canSwitchMode = modeProp === undefined || onModeChange !== undefined
  // Reduced motion decides the start, not the limit: a reader may still turn motion on.
  const initialMode = reduced ? "still" : "live"
  const mode = canSwitchMode ? (modeProp ?? innerMode ?? initialMode) : reduced ? "still" : modeProp!
  const live = mode === "live"
  const setMode = (next: "still" | "live") => {
    setPaused(false)
    if (onModeChange) onModeChange(next)
    else setInnerMode(next)
  }

  useEffect(() => {
    setStack([])
    setSelectedId(null)
  }, [root.id, interaction])

  const layout = useMemo(() => computeLayout(diagram), [diagram])
  const resolved = useMemo(() => resolveState(diagram, activeState), [diagram, activeState])

  // Canvas size: track width to derive a height that matches the diagram's aspect ratio,
  // so wide diagrams don't sit in a tall empty box (unless the caller fixes a height).
  const canvasRef = useRef<HTMLDivElement>(null)
  const [canvasWidth, setCanvasWidth] = useState(0)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setCanvasWidth(Math.round(entry?.contentRect.width ?? 0)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  // With one finger, panning and scrolling the page are the same gesture. The page wins until the diagram is expanded.
  const coarse = useMediaQuery(COARSE_POINTER)
  const canPan = interaction === "full" && (!coarse || expanded)
  const bounds = useMemo(() => boundsOf(layout), [layout])
  const autoHeight = canvasWidth
    ? Math.round(Math.min(560, Math.max(280, (canvasWidth * bounds.h) / bounds.w + 72)))
    : 360
  const canvasHeight = height ?? autoHeight

  // Escape closes the docs panel first, then the expanded view
  const docsOpen = useRef(false)
  const docsWanted = Boolean(selectedId && diagram.nodes.find((n) => n.id === selectedId)?.docs)
  docsOpen.current = docsWanted
  useEffect(() => {
    if (!expanded && !docsWanted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (docsOpen.current) setSelectedId(null)
      else setExpanded(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [expanded, docsWanted])

  const nodes = useMemo(() => {
    // outer groups first and lower, so a parent sits behind its children
    const depth = (id: string, n = 0): number => {
      const parent = diagram.groups.find((g) => g.id === id)?.parent
      return parent && n < diagram.groups.length ? depth(parent, n + 1) : n
    }
    const groupNodes: GroupFlowNode[] = diagram.groups
      .filter((g) => layout.groups[g.id] && !resolved.hidden(g.id))
      .sort((a, b) => depth(a.id) - depth(b.id))
      .map((group) => {
        const box = layout.groups[group.id]!
        return {
          id: `group:${group.id}`,
          type: "docframesGroup",
          position: { x: box.x, y: box.y },
          data: { group, status: resolved.status(group.id), locale },
          style: { width: box.w, height: box.h },
          zIndex: depth(group.id) - 10,
          selectable: false,
          draggable: false,
          focusable: false,
        }
      })
    const docframesNodes: DocframesFlowNode[] = diagram.nodes
      .filter((n) => !resolved.hidden(n.id))
      .map((node) => {
        const box = layout.nodes[node.id]!
        const interactive = canInspect && Boolean(node.explanation || node.drilldown || (node.docs && docs[node.docs]))
        return {
          id: node.id,
          type: "docframes",
          position: { x: box.x, y: box.y },
          width: box.w,
          height: box.h,
          data: {
            node,
            status: resolved.status(node.id),
            say: resolved.say(node.id),
            locale,
            interactive,
            selected: selectedId === node.id,
          },
          draggable: false,
          connectable: false,
          focusable: interactive,
          ariaRole: interactive ? "button" : undefined,
          domAttributes: interactive ? { "aria-expanded": selectedId === node.id } : undefined,
          ariaLabel: `${tr(node.label)}${node.sublabel ? `, ${tr(node.sublabel)}` : ""}`,
        }
      })
    return [...groupNodes, ...docframesNodes]
  }, [diagram, layout, resolved, locale, selectedId, canInspect, tr])

  const moving = useMemo(() => movingEdges(diagram), [diagram])
  const edges = useMemo<DocframesFlowEdge[]>(
    () =>
      diagram.edges
        .filter((e) => !resolved.hidden(edgeId(e)))
        .map((edge) => {
          const id = edgeId(edge)
          const sides = edgeSides(edge, layout, diagram.layout.direction)
          return {
            id,
            type: "docframes",
            source: edge.from,
            target: edge.to,
            sourceHandle: `s-${sides.source}`,
            targetHandle: `t-${sides.target}`,
            focusable: false,
            data: {
              variant: edge.variant,
              status: resolved.status(id),
              label: tr(edge.label),
              packet: activeState ? resolved.hasPacket(id) : moving.has(id),
              live,
              paused,
              markerId,
            },
          }
        }),
    [diagram, layout, resolved, activeState, moving, live, paused, markerId, tr],
  )

  // Refit when the visible set or the canvas size changes.
  const visibleKey = nodes.map((n) => n.id).join("|")
  const fit = useCallback(
    (animate: boolean) => fitView({ padding: 0.08, maxZoom: 1.1, duration: animate && !reduced ? 320 : 0 }),
    [fitView, reduced],
  )
  useEffect(() => {
    const id = requestAnimationFrame(() => fit(true))
    return () => cancelAnimationFrame(id)
  }, [visibleKey, fit])
  useEffect(() => {
    const id = requestAnimationFrame(() => fit(false))
    return () => cancelAnimationFrame(id)
  }, [canvasWidth, canvasHeight, expanded, fit])

  const onNodeClick = useCallback<NodeMouseHandler>((_, node) => {
    if (node.type !== "docframes") return
    const data = (node as DocframesFlowNode).data
    if (!data.interactive) return
    openedByKeyboard.current = false
    setSelectedId((cur) => (cur === node.id ? null : node.id))
  }, [])

  const nodeElement = (id: string) => canvasRef.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)
  const closeExplain = () => {
    if (selectedId && canvasRef.current?.contains(document.activeElement)) nodeElement(selectedId)?.focus()
    setSelectedId(null)
  }
  // React Flow only handles Enter for selectable nodes, and ours are not.
  const onCanvasKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && selectedId) {
      event.stopPropagation() // close the panel first, the expanded view on the next press
      closeExplain()
      return
    }
    if (event.key !== "Enter" && event.key !== " ") return
    const id = (event.target as HTMLElement).dataset.id
    if (!id || nodeElement(id) !== event.target || !nodes.some((n) => n.id === id && n.focusable)) return
    event.preventDefault()
    openedByKeyboard.current = true
    setSelectedId((cur) => (cur === id ? null : id))
  }

  const selected = diagram.nodes.find((n) => n.id === selectedId)
  const drillTarget = selected?.drilldown ? resolve?.(selected.drilldown) : undefined
  const docsPage = selected?.docs ? docs[selected.docs] : undefined
  const drill = drillTarget
    ? () => {
        setStack([...stack, drillTarget])
        setSelectedId(null)
        canvasRef.current?.focus({ preventScroll: true })
      }
    : undefined
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const kindsPresent = NODE_KINDS.filter((k) => diagram.nodes.some((n) => n.kind === k))
  const hasPackets = edges.some((e) => e.data?.packet)
  const showMotion = canSwitchMode && (hasPackets || keepMotionControls)

  return (
    <figure
      className={cn("docframes-diagram not-prose", className)}
      data-preset={diagram.preset}
      data-focus={resolved.hasFocus || undefined}
      data-expanded={expanded || undefined}
      data-pan={canPan || undefined}
      data-docs={docsPage ? "" : undefined}
    >
      <EdgeMarkers id={markerId} />
      {expanded ? <div className="docframes-diagram__backdrop" onClick={() => setExpanded(false)} aria-hidden /> : null}
      {showTitle || canInspect || showMotion ? (
        <div className="docframes-diagram__bar">
          <div className="docframes-diagram__crumbs">
            {stack.length ? (
              <>
                <button type="button" onClick={() => setStack([])}>
                  {tr(root.title)}
                </button>
                {stack.map((d, i) => (
                  <span key={d.id} className="contents">
                    <ChevronRight size={14} aria-hidden />
                    {i === stack.length - 1 ? (
                      <span aria-current="page">{tr(d.title)}</span>
                    ) : (
                      <button type="button" onClick={() => setStack(stack.slice(0, i + 1))}>
                        {tr(d.title)}
                      </button>
                    )}
                  </span>
                ))}
              </>
            ) : showTitle ? (
              <span>{tr(diagram.title)}</span>
            ) : null}
          </div>
          <div className="docframes-diagram__tools">
            {showMotion ? (
              <>
                {live ? (
                  <button
                    type="button"
                    className="docframes-icon-btn"
                    onClick={() => setPaused((p) => !p)}
                    disabled={!hasPackets}
                    aria-label={m(paused ? "motionResume" : "motionPause")}
                    title={m(!hasPackets ? "motionNone" : paused ? "motionResume" : "motionPause")}
                  >
                    {paused ? <Play size={14} /> : <Pause size={14} />}
                  </button>
                ) : null}
                <div className="docframes-segment" role="group" aria-label={m("motion")}>
                  {(["still", "live"] as const).map((value) => (
                    <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>
                      {m(value)}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {canPan ? (
              <button
                type="button"
                className="docframes-icon-btn"
                onClick={() => fit(true)}
                aria-label={m("fitView")}
                title={m("fitView")}
              >
                <Scan size={14} />
              </button>
            ) : null}
            {canInspect ? (
              <button
                type="button"
                className="docframes-icon-btn"
                onClick={() => setExpanded((e) => !e)}
                aria-label={expanded ? m("collapse") : m("expand")}
                title={expanded ? m("collapse") : m("expand")}
                aria-pressed={expanded}
              >
                {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div
        ref={canvasRef}
        className="docframes-diagram__canvas"
        style={{ height: expanded ? undefined : canvasHeight }}
        tabIndex={-1}
        onKeyDown={canInspect ? onCanvasKeyDown : undefined}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={canInspect ? onNodeClick : undefined}
          onPaneClick={canInspect ? () => setSelectedId(null) : undefined}
          panOnDrag={canPan}
          zoomOnPinch={canPan}
          disableKeyboardA11y
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          panOnScroll={false}
          preventScrolling={false}
          minZoom={0.2}
          maxZoom={1.6}
          fitView
          fitViewOptions={{ padding: 0.08, maxZoom: 1.1 }}
          proOptions={{ hideAttribution: false }}
        >
          <Background
            variant={diagram.preset === "blueprint" ? BackgroundVariant.Lines : BackgroundVariant.Dots}
            gap={diagram.preset === "blueprint" ? 24 : 18}
            size={1.2}
            color="var(--canvas-dot)"
          />
        </ReactFlow>

        <AnimatePresence>
          {selected && !docsPage ? (
            <motion.aside
              key={selected.id}
              className="docframes-explain"
              variants={fadeIn}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, transition: transition.exit }}
              aria-label={m("explain")}
              tabIndex={-1}
              ref={(el: HTMLElement | null) => {
                if (el && openedByKeyboard.current) {
                  openedByKeyboard.current = false
                  el.focus({ preventScroll: true })
                }
              }}
            >
              <ExplainPanel node={selected} onClose={closeExplain} onDrill={drill} />
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {selected && docsPage ? (
                <motion.aside
                  key="docs"
                  className="docframes-docs"
                  initial={{ x: "100%" }}
                  animate={{ x: 0, transition: { duration: reduced ? 0 : 0.22, ease: [0.2, 0, 0, 1] } }}
                  exit={{ x: "100%", transition: { duration: reduced ? 0 : 0.16 } }}
                  aria-label={docsPage.title}
                  tabIndex={-1}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation()
                      closeExplain()
                    }
                  }}
                  ref={(el: HTMLElement | null) => {
                    if (el && openedByKeyboard.current) {
                      openedByKeyboard.current = false
                      el.focus({ preventScroll: true })
                    }
                  }}
                >
                  <DocsPanel key={selected.id} node={selected} page={docsPage} onClose={closeExplain} onDrill={drill} />
                </motion.aside>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}

      {showLegend && kindsPresent.length > 1 ? (
        <figcaption className="docframes-legend">
          <span className="sr-only">{m("legend")}: </span>
          {kindsPresent.map((kind) => (
            <span key={kind} className="docframes-legend__item" style={{ color: `var(--kind-${kind}-ink)` }}>
              <Icon name={iconForKind(kind)} size={13} />
              <span>{m(`kind_${kind}`)}</span>
            </span>
          ))}
        </figcaption>
      ) : null}

      <TextOutline diagram={diagram} />
    </figure>
  )
}

function ExplainPanel({ node, onClose, onDrill }: { node: DiagramNode; onClose: () => void; onDrill?: () => void }) {
  const { tr, m } = useT()
  return (
    <div className="docframes-explain__inner">
      <div className="docframes-explain__head">
        <span className="docframes-explain__icon" style={{ color: `var(--kind-${node.kind}-ink)` }}>
          <Icon name={node.icon ?? iconForKind(node.kind)} size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="docframes-explain__title">{tr(node.label)}</p>
          {node.sublabel ? <p className="docframes-explain__sub">{tr(node.sublabel)}</p> : null}
        </div>
        <button type="button" className="docframes-icon-btn" onClick={onClose} aria-label={m("close")}>
          <X size={14} />
        </button>
      </div>
      {node.explanation ? <p className="docframes-explain__body">{tr(node.explanation)}</p> : null}
      {onDrill ? (
        <button type="button" className="docframes-explain__drill" onClick={onDrill}>
          {m("openInside")}
          <ChevronRight size={14} aria-hidden />
        </button>
      ) : null}
    </div>
  )
}

/** A node's own documentation page, beside the diagram. Stays open while the reader clicks other nodes. */
function DocsPanel({ node, page, onClose, onDrill }: { node: DiagramNode; page: DiagramDocsPage; onClose: () => void; onDrill?: () => void }) {
  const { tr, m } = useT()
  return (
    <div className="docframes-docs__inner">
      <div className="docframes-docs__head">
        <span className="docframes-explain__icon" style={{ color: `var(--kind-${node.kind}-ink)` }}>
          <Icon name={node.icon ?? iconForKind(node.kind)} size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="docframes-docs__title">{page.title}</p>
          {node.sublabel ? <p className="docframes-explain__sub">{tr(node.sublabel)}</p> : null}
        </div>
        <button type="button" className="docframes-icon-btn" onClick={onClose} aria-label={m("close")}>
          <X size={16} />
        </button>
      </div>
      <div className="docframes-docs__scroll">
        {page.description ? <p className="docframes-docs__lead">{page.description}</p> : null}
        <div className="docframes-docs__body docframes-prose">{page.body}</div>
        {onDrill ? (
          <button type="button" className="docframes-explain__drill" onClick={onDrill}>
            {m("openInside")}
            <ChevronRight size={14} aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  )
}

/** Screen-reader (and no-JS) text version of the diagram. */
function TextOutline({ diagram }: { diagram: DiagramIR }) {
  const { tr } = useT()
  const label = (id: string) => {
    const node = diagram.nodes.find((n) => n.id === id)
    return node ? tr(node.label) : id
  }
  return (
    <div className="sr-only">
      <p>{tr(diagram.title)}</p>
      {diagram.description ? <p>{tr(diagram.description)}</p> : null}
      <ul>
        {diagram.nodes.map((n) => (
          <li key={n.id}>
            {tr(n.label)}
            {n.explanation ? `: ${tr(n.explanation)}` : ""}
          </li>
        ))}
      </ul>
      <ul>
        {diagram.edges.map((e) => (
          <li key={edgeId(e)}>
            {label(e.from)} → {label(e.to)}
            {e.label ? ` (${tr(e.label)})` : ""}
          </li>
        ))}
      </ul>
    </div>
  )
}
