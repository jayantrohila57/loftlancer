import "server-only"

import { cache } from "react"

// Like next-intl's request-locale cache, this mutable record is isolated to
// the current React server render and never shared between requests.
const getSurfaceStore = cache((): { surface?: string } => ({}))

export function setRequestI18nSurface(surface: string) {
  getSurfaceStore().surface = surface
}

export function getRequestI18nSurface(): string | undefined {
  return getSurfaceStore().surface
}
