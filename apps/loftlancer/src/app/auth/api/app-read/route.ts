import { withRequestLogging } from "@packages/logger/server"
import "server-only"

import {
  listManagementHistory,
  readOrganizationSetupDraft,
  readOrgInvitationPreview,
} from "@modules/org/server"

import "@/shared/auth/auth.bootstrap"
import {
  getAuth,
  getSessionCookie,
  getTrustedAuthOrigins,
  readSocialProviderAvailability,
  verifyOAuthConsentSearchParams,
} from "@packages/better-auth"
import { canEditOrganizationSettings } from "@packages/better-auth/integration/better-auth.org-access-control"
import { getDb } from "@packages/drizzle"
import {
  member,
  organization,
  organizationProfile,
  ssoProvider,
  studioJoinOnboarding,
  studioOnboardingProgress,
} from "@packages/drizzle/schema"
import { and, asc, eq, sql } from "drizzle-orm"
import { toSurfaceSession } from "@/shared/auth/surface-session.dto"

const privateJson = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })

async function handleGET(request: Request) {
  const params = new URL(request.url).searchParams
  const operation = params.get("operation")
  if (operation === "social-providers")
    return privateJson(readSocialProviderAvailability())
  const session = getSessionCookie(request.headers)
    ? await getAuth().api.getSession({ headers: request.headers })
    : null
  if (operation === "session") {
    if (!session) return privateJson(null)
    return privateJson(toSurfaceSession(session))
  }
  if (!session?.user || !session.session)
    return privateJson({ error: "Unauthorized" }, 401)
  const userId = session.user.id
  const db = getDb()
  if (!db) return privateJson({ error: "Database unavailable" }, 503)
  switch (operation) {
    case "membership": {
      const memberships = await db
        .select({ organizationId: member.organizationId })
        .from(member)
        .where(eq(member.userId, userId))
        .limit(1)
      return privateJson(memberships.length > 0)
    }
    case "organizations":
    case "organization": {
      const slug = params.get("slug")
      if (operation === "organization" && (!slug || slug.length > 200))
        return privateJson({ error: "Invalid slug" }, 400)
      const rows = await db
        .select({
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          logo: organization.logo,
          role: member.role,
        })
        .from(member)
        .innerJoin(organization, eq(member.organizationId, organization.id))
        .where(
          and(
            eq(member.userId, userId),
            operation === "organization" && slug
              ? eq(organization.slug, slug)
              : undefined
          )
        )
      return privateJson(
        operation === "organization" ? (rows[0] ?? null) : rows
      )
    }
    case "onboarding": {
      const [[row], [join]] = await Promise.all([
        db
          .select()
          .from(studioOnboardingProgress)
          .where(eq(studioOnboardingProgress.userId, userId))
          .limit(1),
        db
          .select({
            organizationId: studioJoinOnboarding.organizationId,
            finishedAt: studioJoinOnboarding.finishedAt,
          })
          .from(studioJoinOnboarding)
          .where(eq(studioJoinOnboarding.userId, userId))
          .limit(1),
      ])
      return privateJson({ row: row ?? null, join: join ?? null })
    }
    case "created-organization": {
      const activeId =
        "activeOrganizationId" in session.session
          ? session.session.activeOrganizationId
          : null
      const owned = await db
        .select({
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          type: organizationProfile.type,
          description: organizationProfile.description,
        })
        .from(organization)
        .innerJoin(
          member,
          and(
            eq(member.organizationId, organization.id),
            eq(member.userId, userId),
            eq(member.role, "owner")
          )
        )
        .leftJoin(
          organizationProfile,
          eq(organizationProfile.organizationId, organization.id)
        )
        .orderBy(organization.id)
      // Recovery after create succeeds but active-session/progress sync fails.
      // Return only an owned identity; explicit Continue confirms the selected org.
      const created = owned.find((item) => item.id === activeId) ?? owned[0]
      return privateJson(created ?? null)
    }
    case "invitation-preview": {
      const invitationId = params.get("invitationId")
      if (!invitationId || invitationId.length > 200)
        return privateJson({ error: "Invalid invitation" }, 400)
      const preview = await readOrgInvitationPreview(invitationId)
      return privateJson(
        preview?.email.toLowerCase() === session.user.email.toLowerCase()
          ? preview
          : null
      )
    }
    case "management-history":
    case "setup-draft": {
      const organizationId = params.get("organizationId")
      if (!organizationId || organizationId.length > 200)
        return privateJson({ error: "Invalid organization" }, 400)
      const [membership] = await db
        .select({ role: member.role })
        .from(member)
        .where(
          and(
            eq(member.userId, userId),
            eq(member.organizationId, organizationId)
          )
        )
        .limit(1)
      if (!membership || !canEditOrganizationSettings(membership.role))
        return privateJson({ error: "Forbidden" }, 403)
      if (operation === "setup-draft")
        return privateJson(await readOrganizationSetupDraft(organizationId))
      const page = Number(params.get("page") ?? "1")
      if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
        return privateJson({ error: "Invalid page" }, 400)
      return privateJson(
        await listManagementHistory({
          organizationId,
          actorUserId: userId,
          page,
        })
      )
    }
    case "sso-connections": {
      const organizationId = params.get("organizationId")
      if (!organizationId || organizationId.length > 200)
        return privateJson({ error: "Invalid organization" }, 400)
      const [membership] = await db
        .select({ role: member.role })
        .from(member)
        .where(
          and(
            eq(member.userId, userId),
            eq(member.organizationId, organizationId)
          )
        )
        .limit(1)
      if (!membership || !canEditOrganizationSettings(membership.role))
        return privateJson({ error: "Forbidden" }, 403)
      const rows = await db
        .select({
          id: ssoProvider.id,
          domain: ssoProvider.domain,
          issuer: ssoProvider.issuer,
          protocol: sql<string>`case when ${ssoProvider.oidcConfig} is not null then 'OIDC' when ${ssoProvider.samlConfig} is not null then 'SAML' else '' end`,
        })
        .from(ssoProvider)
        .where(eq(ssoProvider.organizationId, organizationId))
        .orderBy(asc(ssoProvider.domain))
      return privateJson(rows)
    }
    default:
      return privateJson({ error: "Unknown operation" }, 400)
  }
}

async function handlePOST(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin || !getTrustedAuthOrigins().includes(origin))
    return privateJson({ error: "Forbidden" }, 403)
  if (
    request.headers
      .get("content-type")
      ?.split(";", 1)[0]
      ?.trim()
      .toLowerCase() !== "application/json"
  )
    return privateJson({ error: "Invalid content type" }, 415)
  const session = getSessionCookie(request.headers)
    ? await getAuth().api.getSession({ headers: request.headers })
    : null
  if (!session?.user || !session.session)
    return privateJson({ error: "Unauthorized" }, 401)
  let input: Record<string, unknown>
  try {
    const maxBytes = 16_000
    const length = Number(request.headers.get("content-length") ?? 0)
    if (!Number.isFinite(length) || length > maxBytes)
      return privateJson({ error: "Payload too large" }, 413)
    const reader = request.body?.getReader()
    if (!reader) return privateJson({ error: "Invalid input" }, 400)
    const decoder = new TextDecoder("utf-8", { fatal: true })
    let raw = ""
    let bytes = 0
    try {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        bytes += chunk.value.byteLength
        if (bytes > maxBytes)
          return privateJson({ error: "Payload too large" }, 413)
        raw += decoder.decode(chunk.value, { stream: true })
      }
      raw += decoder.decode()
    } finally {
      await reader.cancel().catch(() => {})
      reader.releaseLock()
    }
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return privateJson({ error: "Invalid input" }, 400)
    input = parsed as Record<string, unknown>
  } catch {
    return privateJson({ error: "Invalid input" }, 400)
  }
  if (input.operation === "verify-consent") {
    if (typeof input.query !== "string") return privateJson(null)
    return privateJson(
      await verifyOAuthConsentSearchParams(new URLSearchParams(input.query))
    )
  }
  if (input.operation === "set-active") {
    if (
      typeof input.organizationId !== "string" ||
      input.organizationId.length > 200
    )
      return privateJson({ error: "Invalid organization" }, 400)
    const db = getDb()
    if (!db) return privateJson({ error: "Database unavailable" }, 503)
    const [membership] = await db
      .select({ id: member.id })
      .from(member)
      .where(
        and(
          eq(member.userId, session.user.id),
          eq(member.organizationId, input.organizationId)
        )
      )
      .limit(1)
    if (!membership) return privateJson({ error: "Forbidden" }, 403)
    await getAuth().api.setActiveOrganization({
      headers: request.headers,
      body: { organizationId: input.organizationId },
    })
    return privateJson({ ok: true })
  }
  return privateJson({ error: "Unknown operation" }, 400)
}

export const GET = withRequestLogging("auth", "app-read", handleGET)
export const POST = withRequestLogging("auth", "app-write", handlePOST)
