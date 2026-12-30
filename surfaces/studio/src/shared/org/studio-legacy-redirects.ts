import { buildLocaleAppPath } from "@features/i18n/locale-path"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { STUDIO_RESERVED_ORG_SLUGS } from "@/shared/org/studio-org.constants"

const LOCALES = ["en-us", "en-in", "es-es"] as const
const reservedOrgSlugs = new Set<string>(STUDIO_RESERVED_ORG_SLUGS)
const isLocale = (
  segment: string | undefined
): segment is (typeof LOCALES)[number] =>
  Boolean(segment && (LOCALES as readonly string[]).includes(segment))

/** Move legacy workspace/settings URLs and the former surface-first UI path
 * to the canonical locale-first Studio route. Non-localized APIs never match. */
export function studioLegacyRedirectResponse(
  request: NextRequest
): NextResponse | null {
  const pathname = request.nextUrl.pathname
  const parts = pathname.split("/").filter(Boolean)
  const unified = process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
  const base = unified
    ? "/studio"
    : (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "")
  let lang: string
  let segments: string[]
  let legacyMount = false

  if (isLocale(parts[0]) && parts[1] === "studio") {
    lang = parts[0]
    segments = parts.slice(2)
  } else if (parts[0] === "studio" && isLocale(parts[1])) {
    lang = parts[1]
    segments = parts.slice(2)
    legacyMount = unified
  } else if (!unified) {
    const standalone =
      base && pathname.startsWith(`${base}/`)
        ? pathname.slice(base.length)
        : pathname
    const standaloneParts = standalone.split("/").filter(Boolean)
    if (!isLocale(standaloneParts[0])) return null
    lang = standaloneParts[0]
    segments = standaloneParts.slice(1)
  } else {
    return null
  }

  const redirectPath = (path: string) => {
    const url = request.nextUrl.clone()
    url.pathname = buildLocaleAppPath(base, lang, path === "/" ? "" : path)
    if (url.pathname === pathname) return null
    return NextResponse.redirect(url, 308)
  }

  if (segments[0] === "organizations" && segments[1] === "create")
    return redirectPath("/organizations/new")
  if (segments[0] === "organizations" && segments[1] === "list")
    return redirectPath("/organizations")
  const org = segments[0]
  if (org && !reservedOrgSlugs.has(org)) {
    if (segments[1] === "billing") {
      const rest = segments.slice(2).join("/")
      return redirectPath(`/settings/${org}/billing${rest ? `/${rest}` : ""}`)
    }
    if (segments[1] === "settings") {
      const rest = segments.slice(2).join("/")
      const mappedRest = !rest
        ? "general"
        : rest === "members/invitations"
          ? "invitations"
          : rest
      return redirectPath(`/settings/${org}/${mappedRest}`)
    }
  }
  return legacyMount ? redirectPath(`/${segments.join("/")}`) : null
}
