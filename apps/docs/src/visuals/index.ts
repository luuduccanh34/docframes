import { defineVisuals } from "@docframes/flow/validate"
import { cacheAside } from "./docframes/cache-aside.diagram"
import { docframesSystem } from "./docframes/system.diagram"
import { sparkArchitecture, sparkDriver } from "./spark/architecture.diagram"
import { sparkPipeline } from "./spark/pipeline.diagram"
import { sparkPlace } from "./spark/place.diagram"
import { supermartJob } from "./spark/supermart-job.diagram"
import { supermartJobFlow } from "./spark/supermart-job.flow"
import { sparkVersions } from "./spark/versions.changes"

/** Every diagram, flow and version file of this site. Cross-checked at startup; MDX refers to them by id. */
export const visuals = defineVisuals({
  diagrams: [docframesSystem, cacheAside, sparkPlace, sparkArchitecture, sparkDriver, supermartJob, sparkPipeline],
  flows: [supermartJobFlow],
  changes: [sparkVersions],
})
