import "server-only"

import { redirectToExternalDestination } from "@features/i18n/redirect-external"
import {
  billingBeginUpgradeService,
  billingCustomerProfileService,
  billingSetupPaymentService,
} from "@modules/billing/server"
import { studioOnboardingPlanCheckoutReturnUrls } from "@modules/billing/utils/billing.checkout-return-url"
import { canManageOrganizationBilling } from "@modules/org/utils/org.member-role"
import { getDb } from "@packages/drizzle"
import {
  invitation,
  member,
  organization,
  studioJoinOnboarding,
} from "@packages/drizzle/schema"
import { and, eq } from "drizzle-orm"
import {
  listStudioOrganizationsForSession,
  requireStudioAccess,
} from "@/shared/auth/studio.session"
import { serverEnv } from "@/shared/config/studio.server-env"
import type { StudioOnboardingStepId } from "@/shared/onboarding/studio-onboarding.config"
import {
  studioOnboardingCanAccessStep,
  studioOnboardingStepPath,
} from "@/shared/onboarding/studio-onboarding.config"
import {
  loadStudioOnboardingView,
  markStudioOnboardingStepComplete,
  setStudioOnboardingPlanTier,
  upsertStudioOnboardingProgress,
} from "@/shared/onboarding/studio-onboarding.state.server"
import { redirectStudio } from "@/shared/org/studio-org.redirect"

async function guardOnboardingStep(
  lang: string,
  stepId: StudioOnboardingStepId
) {
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  if (view.finished && view.organizationSlug) {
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
  const { session, organizations } = await guardOnboardingStep(lang, "plan")
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  const organization = organizations.find((item) => item.id === activeId)
  if (!organization) {
    redirectStudio(lang, "/onboarding/organization")
  }
  if (!canManageOrganizationBilling(organization.role))
    throw new Error("You do not have permission to manage billing.")

  await setStudioOnboardingPlanTier(session.user.id, planTier)
  const returnUrls = studioOnboardingPlanCheckoutReturnUrls({
    origin:
      process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
        ? new URL(
            "/studio",
            serverEnv.STUDIO_APP_URL ?? serverEnv.APP_PUBLIC_URL
          ).toString()
        : (serverEnv.STUDIO_APP_URL ?? serverEnv.APP_PUBLIC_URL),
    lang,
  })

  if (planTier === "free") {
    const setup = await billingSetupPaymentService({
      organizationId: organization.id,
      successUrl: returnUrls.successUrl,
      cancelUrl: returnUrls.cancelUrl,
      branding: {
        displayName: "Loftlancer",
        backgroundColor: "#171717",
        buttonColor: "#f5f5f5",
        fontFamily: "inter",
        submitMessage:
          "The Starter plan is free. Your payment method will be saved for future use; no payment is due today.",
      },
    })
    return { setupUrl: setup.data.setupUrl }
  }

  const upgrade = await billingBeginUpgradeService({
    organizationId: organization.id,
    actorUserId: session.user.id,
    successUrl: returnUrls.successUrl,
    cancelUrl: returnUrls.cancelUrl,
  })
  if (upgrade.data?.paymentUrl) {
    redirectToExternalDestination(upgrade.data.paymentUrl)
  }
  await markStudioOnboardingStepComplete(session.user.id, "plan", organizations)
  redirectStudio(lang, "/onboarding/invite")
}

export async function completeStudioOnboardingPlanCheckout(lang: string) {
  const { session, organizations, view } = await guardOnboardingStep(
    lang,
    "plan"
  )
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  const organization = organizations.find((item) => item.id === activeId)
  if (!organization || !canManageOrganizationBilling(organization.role))
    throw new Error("You do not have permission to manage billing.")
  if (view.planTier !== "free")
    throw new Error("No free plan setup is pending.")
  const profile = await billingCustomerProfileService({
    organizationId: organization.id,
  })
  if (!profile.data.paymentMethod)
    throw new Error("Payment method setup has not completed.")
  await markStudioOnboardingStepComplete(session.user.id, "plan", organizations)
}

export async function skipStudioOnboardingInviteStep(lang: string) {
  await finishStudioOnboarding(lang)
}

export async function finishStudioOnboardingAfterInvite(lang: string) {
  await finishStudioOnboarding(lang)
}

async function finishStudioOnboarding(lang: string) {
  const { session, organizations, view } = await guardOnboardingStep(
    lang,
    "invite"
  )
  const slug = view.organizationSlug ?? organizations[0]?.slug
  if (!slug) {
    redirectStudio(lang, "/onboarding/organization")
  }
  await markStudioOnboardingStepComplete(
    session.user.id,
    "invite",
    organizations
  )
  redirectStudio(lang, `/${slug}`)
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
  if (organizations.length === 0) {
    return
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
