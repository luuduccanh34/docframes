"use client"

import { createContext, useCallback, useContext, type ReactNode } from "react"
import { DEFAULT_LOCALE, message, t, type Locale, type Localized, type MessageKey } from "./index"

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

/** Returns helpers bound to the current locale: `tr(localized)` and `m(key, vars)`. */
export function useT() {
  const locale = useLocale()
  const tr = useCallback((v: Localized | undefined) => t(v, locale), [locale]) as {
    (v: Localized): string
    (v: Localized | undefined): string | undefined
  }
  const m = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => message(locale, key, vars),
    [locale],
  )
  return { locale, tr, m }
}
