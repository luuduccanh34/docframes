"use client"

import { useSyncExternalStore } from "react"

/**
 * Learner progress, stored per browser (localStorage). Every read/write is guarded:
 * private windows and blocked storage must not break the page.
 */
const KEY = "docframes:progress:v1"
const EVENT = "docframes:progress"

export type FlowProgress = { step: number; done: boolean; updatedAt: number }
export type ProgressStore = { flows: Record<string, FlowProgress>; pages: Record<string, number> }

const empty: ProgressStore = { flows: {}, pages: {} }
let cache: ProgressStore | null = null
let cacheRaw: string | null = null

function read(): ProgressStore {
  if (typeof window === "undefined") return empty
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw === cacheRaw && cache) return cache
    cacheRaw = raw
    cache = raw ? { ...empty, ...(JSON.parse(raw) as ProgressStore) } : empty
    return cache
  } catch {
    return empty
  }
}

function write(next: ProgressStore) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable: progress is just not remembered */
  }
  window.dispatchEvent(new Event(EVENT))
}

export function saveFlowStep(flowId: string, step: number, total: number) {
  const store = read()
  const prev = store.flows[flowId]
  const done = Boolean(prev?.done) || step >= total - 1
  write({ ...store, flows: { ...store.flows, [flowId]: { step, done, updatedAt: Date.now() } } })
}

/** Mark a page (lesson slug) as read. */
export function markPageRead(slug: string) {
  const store = read()
  if (store.pages[slug]) return
  write({ ...store, pages: { ...store.pages, [slug]: Date.now() } })
}

export function resetProgress() {
  write(empty)
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

export function useProgress(): ProgressStore {
  return useSyncExternalStore(subscribe, read, () => empty)
}
