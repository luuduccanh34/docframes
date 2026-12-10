// The generated entry file calls registerRoot itself; the site doesn't depend on remotion, so it gets it from here.
export { registerRoot } from "remotion"
import { useEffect, useLayoutEffect, useState } from "react"
import { Composition, continueRender, delayRender } from "remotion"
import { z } from "zod"
import type { Visuals } from "@docframes/flow"
import { LOCALES } from "@docframes/i18n"
import "@fontsource-variable/inter"
import "@fontsource-variable/jetbrains-mono"
import "@docframes/tokens/theme.css"
import "@docframes/flow/styles.css"
import "./styles.css"
import "./bundle.css"
import { FlowVideo } from "./FlowVideo"
import { buildTimeline, compositionId, FORMATS, FPS, type VideoFormat } from "./timeline"

/** What can be changed per render, and edited live in the Studio sidebar. */
export const videoPropsSchema = z.object({
  locale: z.enum(LOCALES),
  theme: z.enum(["light", "dark"]),
})
type VideoProps = z.infer<typeof videoPropsSchema>

/** Fonts are bundled, not fetched, so a render works offline. Wait for them before the first frame. */
function useFonts() {
  const [handle] = useState(() => delayRender("Loading fonts"))
  useEffect(() => {
    const sample = "Aắệ"
    const faces = ["400", "500", "600", "700"].map((w) => `${w} 16px "Inter Variable"`)
    Promise.all([...faces, '400 16px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f, sample)))
      .then(() => continueRender(handle))
      .catch((error: unknown) => {
        throw error
      })
  }, [handle])
}

/** Root component of the Remotion bundle: one landscape and one portrait composition per flow of the site. */
export function videoRoot(visuals: Visuals) {
  const component = (id: string) =>
    function Video({ locale, theme }: VideoProps) {
      useFonts()
      useLayoutEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark")
      }, [theme])
      const flow = visuals.flows[id]!
      return <FlowVideo flow={flow} diagram={visuals.diagrams[flow.diagram]!} locale={locale} rail />
    }

  const compositions = Object.values(visuals.flows).flatMap((flow) => {
    const Video = component(flow.id)
    return (Object.keys(FORMATS) as VideoFormat[]).map((format) => (
      <Composition
        key={format}
        id={compositionId(flow.id, format)}
        component={Video}
        schema={videoPropsSchema}
        defaultProps={{ locale: "vi", theme: "light" } satisfies VideoProps}
        calculateMetadata={({ props }) => ({ durationInFrames: buildTimeline(flow, props.locale).durationInFrames })}
        fps={FPS}
        {...FORMATS[format]}
      />
    ))
  })
  return () => <>{compositions}</>
}
