import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { t } from "@docframes/i18n"
import { Journey } from "@docframes/journey"
import { LOCALES, toLocale } from "@/lib/site"
import { journeys } from "@/visuals/journeys"

type Params = { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ from?: string }> }

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => Object.keys(journeys).map((id) => ({ locale, id })))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, id } = await params
  const journey = journeys[id]
  return journey ? { title: t(journey.title, toLocale(locale)), description: t(journey.summary, toLocale(locale)) } : {}
}

/** A 3D scroll journey, full screen over the site shell. Lessons link here with <Journey id="..." />. */
export default async function Page({ params, searchParams }: Params) {
  const { locale, id } = await params
  const journey = journeys[id]
  if (!journey) notFound()
  const { from } = await searchParams
  // only a path inside this site
  const home = from && /^[\w-]+(\/[\w-]+)*$/.test(from) ? from : ""
  // the plain <main> gives Next.js a normal element to scroll to; the journey itself is fixed
  return (
    <main id="main">
      <Journey journey={journey} home={`/${toLocale(locale)}/${home}`} />
    </main>
  )
}
