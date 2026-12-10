import { defineVisuals } from "@docframes/flow/validate"
import { requestPath } from "./example/request.diagram"
import { requestFlow } from "./example/request.flow"

/** Every diagram and flow of this site. Cross-checked at startup; MDX refers to them by id. */
export const visuals = defineVisuals({
  diagrams: [requestPath],
  flows: [requestFlow],
})
