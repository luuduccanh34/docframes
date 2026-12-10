/**
 * The motion catalog: every animation Docframes allows, with a name, a purpose and exact numbers.
 * Format borrowed from the Motion Prompt catalog (id, slug, meaning, ask, spec, use).
 *
 * Prompting: "use motion `step-swap`" or "#M04". If a motion you need is not here,
 * add it here first (with numbers), then implement it in presets.ts. Never inline ad-hoc animations.
 */
export type MotionEntry = {
  id: string
  slug: MotionSlug
  name: string
  /** One line: what the motion communicates to the learner. */
  meaning: string
  /** Example prompt phrase that requests this motion. */
  ask: string
  /** Exact numbers. */
  spec: string[]
  /** Where it is used in Docframes. */
  use: string
  /** What happens under prefers-reduced-motion. */
  reduced: string
  tags: string[]
}

export type MotionSlug =
  | "fade-in"
  | "rise-in"
  | "stagger-list"
  | "step-swap"
  | "expand-collapse"
  | "highlight-pulse"
  | "dim-others"
  | "packet-flow"
  | "edge-draw"
  | "shared-zoom"
  | "count-up"
  | "callout-pop"
  | "line-focus"
  | "progress-fill"
  | "camera-focus"

export const motionCatalog: MotionEntry[] = [
  {
    id: "M01",
    slug: "fade-in",
    name: "Fade in",
    meaning: "Something new is available; no direction implied.",
    ask: "Fade the panel in with fade-in.",
    spec: ["opacity 0 → 1", "duration 200ms", "ease standard cubic-bezier(0.2,0,0,1)"],
    use: "Popovers, tooltips, lazy-loaded panels.",
    reduced: "Kept (opacity only).",
    tags: ["enter"],
  },
  {
    id: "M02",
    slug: "rise-in",
    name: "Rise in",
    meaning: "Content enters the reading flow below what is already there.",
    ask: "Reveal the section with rise-in.",
    spec: ["opacity 0 → 1", "translateY 8px → 0", "duration 320ms", "ease standard"],
    use: "Sections revealed on scroll, step body text.",
    reduced: "Opacity only.",
    tags: ["enter"],
  },
  {
    id: "M03",
    slug: "stagger-list",
    name: "Stagger list",
    meaning: "These items are a sequence; read them in order.",
    ask: "Show the stages with stagger-list.",
    spec: ["each child uses rise-in", "stagger 50ms", "max 8 children animated, rest appear instantly"],
    use: "Ordered lists of stages, legend entries.",
    reduced: "All children fade together.",
    tags: ["enter", "sequence"],
  },
  {
    id: "M04",
    slug: "step-swap",
    name: "Step swap",
    meaning: "We moved to the next (or previous) step of the same story.",
    ask: "Transition between steps with step-swap.",
    spec: [
      "AnimatePresence mode=wait",
      "exit: opacity → 0, x → -12px * direction, 120ms ease exit",
      "enter: opacity 0 → 1, x 12px * direction → 0, 200ms ease standard",
    ],
    use: "StepPlayer narrative panel.",
    reduced: "Cross-fade 120ms.",
    tags: ["transition", "sequence"],
  },
  {
    id: "M05",
    slug: "expand-collapse",
    name: "Expand / collapse",
    meaning: "Optional detail opens in place without losing your position.",
    ask: "Open the deep-dive with expand-collapse.",
    spec: ["height auto via Radix Collapsible", "duration 200ms", "content opacity 0 → 1 after 60ms"],
    use: "Expandable, Accordion, node explanation drawer.",
    reduced: "Instant.",
    tags: ["disclosure"],
  },
  {
    id: "M06",
    slug: "highlight-pulse",
    name: "Highlight pulse",
    meaning: "This is the element the current step talks about.",
    ask: "Mark the Driver node with highlight-pulse.",
    spec: [
      "ring 2px accent, opacity 0 → 1 in 200ms",
      "one pulse only: outer ring scale 1 → 1.06, opacity 0.5 → 0, 600ms",
      "never loops",
    ],
    use: "Diagram nodes in state.lit.",
    reduced: "Static ring, no pulse.",
    tags: ["emphasis", "diagram"],
  },
  {
    id: "M07",
    slug: "dim-others",
    name: "Dim others",
    meaning: "Everything else is context; focus on what stays bright.",
    ask: "Dim the rest with dim-others.",
    spec: ["opacity 1 → 0.32", "saturation 1 → 0.4", "duration 320ms"],
    use: "Diagram nodes/edges in state.dim.",
    reduced: "Kept (opacity only).",
    tags: ["emphasis", "diagram"],
  },
  {
    id: "M08",
    slug: "packet-flow",
    name: "Packet flow",
    meaning: "Data or control moves along this connection, in this direction.",
    ask: "Send a packet from Driver to Executor with packet-flow.",
    spec: [
      "dot radius 4px, fill --packet",
      "travels along the edge path with SVG animateMotion",
      "duration 1.4s per edge, linear, repeats while the step is active in Live mode",
      "in Still mode: an arrowhead badge sits at 60% of the path",
    ],
    use: "Edges in a step's state.packets. In a standalone diagram: edges with packet: true, or every data edge if none is marked.",
    reduced: "Starts in Still mode; the reader can turn it on.",
    tags: ["flow", "diagram"],
  },
  {
    id: "M09",
    slug: "edge-draw",
    name: "Edge draw",
    meaning: "A new connection is established.",
    ask: "Draw the new edge with edge-draw.",
    spec: ["stroke-dashoffset length → 0", "duration 500ms", "ease standard"],
    use: "Edges that appear for the first time in a step (state.show).",
    reduced: "Fade in.",
    tags: ["enter", "diagram"],
  },
  {
    id: "M10",
    slug: "shared-zoom",
    name: "Shared zoom",
    meaning: "The detail you see is the inside of the thing you clicked.",
    ask: "Open the drilldown with shared-zoom.",
    spec: ["Motion layoutId shared between node and detail panel", "spring stiffness 380 damping 34"],
    use: "Diagram drilldown, node → explanation panel.",
    reduced: "Cross-fade.",
    tags: ["transition", "diagram"],
  },
  {
    id: "M11",
    slug: "count-up",
    name: "Count up",
    meaning: "A measured number; the size matters.",
    ask: "Show the shuffle bytes with count-up.",
    spec: ["from 0 to value", "duration 800ms", "ease out", "only when scrolled into view, once"],
    use: "Stat, metric cells in comparisons.",
    reduced: "Final value immediately.",
    tags: ["data"],
  },
  {
    id: "M12",
    slug: "callout-pop",
    name: "Callout pop",
    meaning: "A short remark attached to one element.",
    ask: "Attach the note to the node with callout-pop.",
    spec: ["scale 0.96 → 1", "opacity 0 → 1", "duration 200ms", "transform-origin at the anchor"],
    use: "Diagram state.say bubbles.",
    reduced: "Fade in.",
    tags: ["emphasis"],
  },
  {
    id: "M13",
    slug: "line-focus",
    name: "Line focus",
    meaning: "These lines of code are what this step executes.",
    ask: "Focus lines 3-5 with line-focus.",
    spec: ["background --code-line-highlight fades in 200ms", "other lines opacity 0.55"],
    use: "CodeBlock linked to step.code.lines.",
    reduced: "Instant.",
    tags: ["emphasis", "code"],
  },
  {
    id: "M14",
    slug: "progress-fill",
    name: "Progress fill",
    meaning: "How far through the lesson you are.",
    ask: "Show progress with progress-fill.",
    spec: ["scaleX from previous to current fraction", "duration 320ms", "transform-origin left"],
    use: "StepPlayer progress bar, course progress.",
    reduced: "Instant.",
    tags: ["progress"],
  },
  {
    id: "M15",
    slug: "camera-focus",
    name: "Camera focus",
    meaning: "Look here now; the rest of the system is still around it.",
    ask: "Move the camera to the shuffle nodes with camera-focus.",
    spec: ["pan + zoom to the lit nodes", "duration 500ms", "ease standard", "zoom at most 1.6x the overview"],
    use: "FlowVideo, between steps. Not used in the interactive StepPlayer, where the learner controls the view.",
    reduced: "Cut to the new framing.",
    tags: ["transition", "diagram", "video"],
  },
]

export function getMotion(slug: MotionSlug): MotionEntry {
  const entry = motionCatalog.find((m) => m.slug === slug)
  if (!entry) throw new Error(`Unknown motion: ${slug}`)
  return entry
}
