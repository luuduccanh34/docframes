import { LocaleProvider } from "@docframes/i18n/react"
import { Journey } from "@docframes/journey"
import { supermartJourney } from "../../../apps/docs/src/visuals/spark/supermart.journey"

/** Frame 1, unchanged. "Back" returns to the page it was opened from. */
export default function Journey3D() {
  return <LocaleProvider locale="vi"><Journey journey={supermartJourney} home="/data-flow" /></LocaleProvider>
}
