export { Diagram, type DiagramInteraction, type DiagramProps, type DiagramDocsPage } from "./Diagram"
export * from "./schema"
/** The IR type. (`Diagram` from this entry point is the React component.) */
export type { Diagram as DiagramIR } from "./schema"
export {
  validateDiagram,
  defineDiagram,
  checkDiagram,
  checkState,
  closest,
  formatPath,
  fromZod,
  type Issue,
  type ValidationResult,
} from "./validate"
export { computeLayout, NODE_W, NODE_H } from "./layout"
export { resolveState, type ElementStatus } from "./resolve"
