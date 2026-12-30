/** Explicit opt-in for future physical API extraction; UI routing alone is not enough. */
export function shouldUseSeparateAppApi(config: {
  readonly unifiedRouting?: string
  readonly apiMode?: string
  readonly apiOrigin?: string
}): boolean {
  return (
    config.unifiedRouting === "true" &&
    config.apiMode === "separate" &&
    Boolean(config.apiOrigin?.trim())
  )
}
