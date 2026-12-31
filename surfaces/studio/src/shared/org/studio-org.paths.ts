import { defaultSupportedLocales } from "@features/i18n/constants"
import { buildLocaleAppPath } from "@features/i18n/locale-path"
import { STUDIO_RESERVED_ORG_SLUGS } from "@/shared/org/studio-org.constants"

const reserved = new Set<string>(STUDIO_RESERVED_ORG_SLUGS)

export function isReservedStudioOrgSlug(slug: string): boolean {
  return reserved.has(slug.trim().toLowerCase())
}

export type StudioNavArea = "organizations" | "workspace" | "settings"

/** next-intl normally returns surface-relative paths; raw legacy and
 * canonical paths can also reach imperative navigation utilities. Strip a
 * surface only alongside a known locale, not an organization slug. */
export function readPathSegments(pathname: string): readonly string[] {
  const segments = pathname.split("/").filter(Boolean)
  const locales = defaultSupportedLocales as readonly string[]
  if (locales.includes(segments[0] ?? "") && segments[1] === "studio")
    return segments.slice(2)
  if (segments[0] === "studio" && locales.includes(segments[1] ?? ""))
    return segments.slice(2)
  return segments
}

export function readStudioNavArea(pathname: string): StudioNavArea {
  const first = readPathSegments(pathname)[0] ?? ""
  if (
    first === "organizations" ||
    first === "invite" ||
    first === "onboarding"
  ) {
    return "organizations"
  }
  if (first === "settings") return "settings"
  return "workspace"
}

/** Org slug from `/{org}/...` or `/settings/{org}/...`. */
export function readOrgSlugFromPathname(pathname: string): string | null {
  const parts = readPathSegments(pathname)
  const first = parts[0]
  if (first === "settings") {
    const slug = parts[1]
    if (!slug || slug === "_account" || isReservedStudioOrgSlug(slug))
      return null
    return slug
  }
  if (!first || isReservedStudioOrgSlug(first)) return null
  return first
}

export function studioOrgPath(slug: string, suffix = ""): string {
  const path = suffix.startsWith("/") ? suffix : suffix ? `/${suffix}` : ""
  return `/${slug}${path}`
}

export function studioSettingsPath(slug: string, suffix = ""): string {
  const path = suffix.startsWith("/") ? suffix : suffix ? `/${suffix}` : ""
  return `/settings/${slug}${path}`
}

export function studioSettingsSuffixFromPathname(
  pathname: string,
  slug: string
): string {
  const prefix = `/settings/${slug}`
  const routePath = `/${readPathSegments(pathname).join("/")}`
  const parts =
    routePath === prefix || routePath.startsWith(`${prefix}/`)
      ? routePath.slice(prefix.length)
      : ""
  return parts.startsWith("/") ? parts : parts ? `/${parts}` : "/general"
}

export function studioAbsolutePath(locale: string, path: string): string {
  const base =
    process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
      ? "/studio"
      : (process.env.NEXT_PUBLIC_BASE_PATH ?? "")
  return buildLocaleAppPath(base, locale, path === "/" ? "" : path)
}
