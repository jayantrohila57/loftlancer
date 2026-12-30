import "server-only"

import { buildLocaleAppUrl } from "@features/i18n/locale-path"
import { stripLeadingLocaleFromPathname } from "@features/i18n/pathname"
import { redirectToExternalDestination } from "@features/i18n/redirect-external"
import { notFound } from "next/navigation"
import { serverEnv } from "@/shared/config/studio.server-env"
import { isReservedStudioOrgSlug } from "@/shared/org/studio-org.paths"
import type { StudioUserOrganization } from "@/shared/org/studio-org.server"
import {
  listStudioUserOrganizations,
  resolveStudioOrganizationMembership,
  setStudioActiveOrganization,
} from "@/shared/org/studio-org.server"
import { readSurfaceSession } from "../../../../auth/src/shared/auth/surface-session.server"

export type StudioSession = NonNullable<
  Awaited<ReturnType<typeof requireStudioAccess>>
>

export async function requireStudioAccess(
  lang: string,
  options?: { readonly returnPath?: string }
) {
  const session = await readSurfaceSession()
  if (!session?.user || !session.session) {
    const login = new URL(
      buildLocaleAppUrl(serverEnv.BETTER_AUTH_URL, lang, "/sign-in")
    )
    const unified = process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
    const studioBase = serverEnv.STUDIO_APP_URL ?? serverEnv.APP_PUBLIC_URL
    const appUrl = unified
      ? new URL("/studio", studioBase).toString()
      : studioBase
    // Callers supply a locale-prefixed path relative to Studio (never a URL).
    // Build the canonical surface URL without duplicating the locale segment.
    const returnPath = options?.returnPath
      ? stripLeadingLocaleFromPathname(options.returnPath)
      : "/"
    login.searchParams.set(
      "returnTo",
      buildLocaleAppUrl(appUrl, lang, returnPath === "/" ? "" : returnPath)
    )
    redirectToExternalDestination(login.toString())
  }
  return session
}

export async function listStudioOrganizationsForSession(lang: string) {
  const session = await requireStudioAccess(lang)
  const organizations = await listStudioUserOrganizations(session.user.id)
  return { session, organizations }
}

export async function requireStudioOrganization(
  lang: string,
  slug: string,
  options?: { readonly syncActive?: boolean }
): Promise<{
  session: StudioSession
  organization: StudioUserOrganization
}> {
  if (isReservedStudioOrgSlug(slug)) notFound()
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}/${slug}`,
  })
  const organization = await resolveStudioOrganizationMembership(
    session.user.id,
    slug
  )
  if (!organization) notFound()
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  if (options?.syncActive !== false && activeId !== organization.id) {
    await setStudioActiveOrganization(organization.id)
  }
  return { session, organization }
}
