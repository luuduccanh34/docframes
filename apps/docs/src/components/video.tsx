"use client"

import { FlowVideo } from "@docframes/video"
import "@docframes/video/styles.css"
import { visuals } from "@/visuals"
import { MissingVisual } from "./visuals"

/**
 * MDX: <FlowVideo id="supermart-job" />
 * Optional: only for sites that install @docframes/video (Remotion). Turn it on in mdx-site.tsx.
 */
export function DocframesVideo({ id }: { id: string }) {
  const flow = visuals.getFlow(id)
  const diagram = flow ? visuals.getDiagram(flow.diagram) : undefined
  if (!flow || !diagram) return <MissingVisual kind="flow" id={id} />
  return <FlowVideo flow={flow} diagram={diagram} />
}
