/** Must match `basePath` in `next.config.ts` when set. Proxy matcher paths are relative to basePath. */
export function readNextBasePath(): string {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true") return "/studio"
  const raw = process.env.NEXT_BASE_PATH?.trim()
  if (!raw) {
    return ""
  }
  const normalized = raw.startsWith("/") ? raw : `/${raw}`
  return normalized.replace(/\/$/, "") || ""
}

export const studioBasePath = readNextBasePath()
