import type { MDXComponents } from "mdx/types"
import { IconGallery, MotionCatalog, NodeKinds, TokenSwatches, TypeScale } from "./showcase"
import { DocframesVideo } from "./video"

/** Site-specific MDX components. The docs site adds its design-system showcases here. */
export const siteMdxComponents: MDXComponents = {
  // optional: needs @docframes/video
  FlowVideo: DocframesVideo,
  MotionCatalog,
  IconGallery,
  NodeKinds,
  TokenSwatches,
  TypeScale,
}
