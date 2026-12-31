import "server-only"

import {
  canManageOrganizationBilling,
  isOrganizationOwnerRole,
} from "@modules/org/utils/org.member-role"
import { getDb } from "@packages/drizzle"
import {
  invitation,
  member,
  organization,
  studioJoinOnboarding,
} from "@packages/drizzle/schema"
import { ORPCError } from "@packages/orpc/server"
import { and, eq } from "drizzle-orm"
import {
  listStudioOrganizationsForSession,
  requireStudioAccess,
} from "@/shared/auth/studio.session"
import type { StudioOnboardingStepId } from "@/shared/onboarding/studio-onboarding.config"
import {
  studioOnboardingCanAccessStep,
  studioOnboardingStepPath,
} from "@/shared/onboarding/studio-onboarding.config"
import {
  loadStudioOnboardingView,
  markStudioOnboardingStepComplete,
  upsertStudioOnboardingProgress,
} from "@/shared/onboarding/studio-onboarding.state.server"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import { completeStarterOnboardingLocally } from "./studio-onboarding-starter.server"

async function guardOnboardingStep(
  lang: string,
  stepId: StudioOnboardingStepId,
  returnFinished = false
) {
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  if (view.finished && view.organizationSlug) {
    if (returnFinished) return { session, organizations, view }
    redirectStudio(lang, `/${view.organizationSlug}`)
  }
  if (view.joinPending) {
    redirectStudio(lang, "/onboarding/join/finish")
  }
  if (
    !studioOnboardingCanAccessStep(
      stepId,
      view.completedSteps,
      organizations.length > 0
    )
  ) {
    redirectStudio(lang, studioOnboardingStepPath(view.currentStep))
  }
  return { session, organizations, view }
}

export async function continueStudioOnboardingPlan(
  lang: string,
  planTier: "free" | "paid"
) {
  const { session, organizations, view } = await guardOnboardingStep(
    lang,
    "plan"
  )
  if (planTier !== "free") {
    throw new ORPCError("FORBIDDEN", {
      data: { code: "onboarding.paid_disabled" },
    })
  }
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  const organization = organizations.find((item) => item.id === activeId)
  if (!organization) redirectStudio(lang, "/onboarding/organization")
  if (!canManageOrganizationBilling(organization.role))
    throw new ORPCError("FORBIDDEN", {
      data: { code: "onboarding.starter_forbidden" },
    })
  if (view.completedSteps.has("plan") && view.planTier !== "free")
    throw new ORPCError("CONFLICT", {
      data: { code: "onboarding.starter_unavailable" },
    })
  await completeStarterOnboardingLocally({
    userId: session.user.id,
    organizationId: organization.id,
  })
  return { next: "invite" as const }
}

/** Legacy provider callback never grants access or marks a plan complete. */
export async function completeStudioOnboardingPlanCheckout(lang: string) {
  const { view } = await guardOnboardingStep(lang, "plan")
  redirectStudio(
    lang,
    view.completedSteps.has("plan") ? "/onboarding/invite" : "/onboarding/plan"
  )
}

export async function skipStudioOnboardingInviteStep(lang: string) {
  const { slug } = await finishStudioOnboarding(lang)
  redirectStudio(lang, `/${slug}`)
}

export async function finishStudioOnboardingAfterInvite(lang: string) {
  const { slug } = await finishStudioOnboarding(lang)
  redirectStudio(lang, `/${slug}`)
}

/** The client navigates on success instead of catching Next's redirect as an error. */
export async function completeStudioOnboardingInviteForClient(lang: string) {
  return finishStudioOnboarding(lang, true)
}

async function finishStudioOnboarding(lang: string, returnFinished = false) {
  const { session, organizations, view } = await guardOnboardingStep(
    lang,
    "invite",
    returnFinished
  )
  const slug = view.organizationSlug ?? organizations[0]?.slug
  if (!slug) {
    redirectStudio(lang, "/onboarding/organization")
  }
  if (!view.finished) {
    await markStudioOnboardingStepComplete(
      session.user.id,
      "invite",
      organizations
    )
  }
  return { slug }
}

export async function goToStudioOnboardingPlanStep(lang: string) {
  await requireStudioAccess(lang)
  redirectStudio(lang, "/onboarding/plan")
}

export async function syncStudioOnboardingAfterOrganizationCreate(
  lang: string
) {
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  if (
    !organizations.some(
      (org) => org.id === activeId && isOrganizationOwnerRole(org.role)
    )
  ) {
    throw new ORPCError("FORBIDDEN", {
      data: { code: "onboarding.starter_forbidden" },
    })
  }
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  const completed = new Set(view.completedSteps)
  completed.add("organization")
  await upsertStudioOnboardingProgress(session.user.id, {
    completedSteps: [...completed],
  })
}

export async function finishStudioOnboardingAfterAcceptedInvitation(
  lang: string,
  invitationId: string
) {
  const session = await requireStudioAccess(lang)
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const [joined] = await db
    .select({ slug: organization.slug })
    .from(invitation)
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .innerJoin(
      member,
      and(
        eq(member.organizationId, organization.id),
        eq(member.userId, session.user.id)
      )
    )
    .where(
      and(
        eq(invitation.id, invitationId),
        eq(invitation.email, session.user.email),
        eq(invitation.status, "accepted")
      )
    )
    .limit(1)
  if (!joined) throw new Error("Accepted invitation not found")
  return { slug: joined.slug }
}

export async function completeJoinOnboarding(
  lang: string,
  organizationId: string
) {
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  const selected = organizations.find((item) => item.id === organizationId)
  if (!selected) throw new Error("Organization membership required")
  const { getAuth } = await import("@packages/better-auth")
  const { headers, cookies } = await import("next/headers")
  const { STUDIO_LAST_ORG_COOKIE } = await import(
    "@/shared/org/studio-org.constants"
  )
  await getAuth().api.setActiveOrganization({
    headers: await headers(),
    body: { organizationId },
  })
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  await db
    .insert(studioJoinOnboarding)
    .values({ userId: session.user.id, organizationId, finishedAt: new Date() })
    .onConflictDoUpdate({
      target: studioJoinOnboarding.userId,
      set: { organizationId, finishedAt: new Date() },
    })
  ;(await cookies()).set(STUDIO_LAST_ORG_COOKIE, selected.slug, {
    path: "/",
    sameSite: "lax",
    maxAge: 31536000,
  })
  return { slug: selected.slug }
}
