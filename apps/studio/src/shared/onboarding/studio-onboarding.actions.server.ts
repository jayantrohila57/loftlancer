"use server"

import { requestStudioAction } from "@/shared/actions/studio-action-client.server"
import type * as Legacy from "./studio-onboarding.action-service.server"

export async function continueStudioOnboardingPlan(
  lang: string,
  planTier: "free" | "paid"
): Promise<Awaited<ReturnType<typeof Legacy.continueStudioOnboardingPlan>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("continue-plan", { lang, planTier })
  return (
    await import("./studio-onboarding.action-service.server")
  ).continueStudioOnboardingPlan(lang, planTier)
}

export async function completeStudioOnboardingPlanCheckout(
  lang: string
): Promise<
  Awaited<ReturnType<typeof Legacy.completeStudioOnboardingPlanCheckout>>
> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction(
      "complete-plan-checkout",
      { lang },
      { allowReadOnlyCookies: true }
    )
  return (
    await import("./studio-onboarding.action-service.server")
  ).completeStudioOnboardingPlanCheckout(lang)
}

export async function skipStudioOnboardingInviteStep(
  lang: string
): Promise<Awaited<ReturnType<typeof Legacy.skipStudioOnboardingInviteStep>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("skip-invite", { lang })
  return (
    await import("./studio-onboarding.action-service.server")
  ).skipStudioOnboardingInviteStep(lang)
}

export async function finishStudioOnboardingAfterInvite(
  lang: string
): Promise<
  Awaited<ReturnType<typeof Legacy.finishStudioOnboardingAfterInvite>>
> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("finish-after-invite", { lang })
  return (
    await import("./studio-onboarding.action-service.server")
  ).finishStudioOnboardingAfterInvite(lang)
}

export async function goToStudioOnboardingPlanStep(
  lang: string
): Promise<Awaited<ReturnType<typeof Legacy.goToStudioOnboardingPlanStep>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("go-plan", { lang })
  return (
    await import("./studio-onboarding.action-service.server")
  ).goToStudioOnboardingPlanStep(lang)
}

export async function syncStudioOnboardingAfterOrganizationCreate(
  lang: string
): Promise<
  Awaited<ReturnType<typeof Legacy.syncStudioOnboardingAfterOrganizationCreate>>
> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("sync-organization-create", { lang })
  return (
    await import("./studio-onboarding.action-service.server")
  ).syncStudioOnboardingAfterOrganizationCreate(lang)
}

export async function finishStudioOnboardingAfterAcceptedInvitation(
  lang: string,
  invitationId: string
): Promise<
  Awaited<
    ReturnType<typeof Legacy.finishStudioOnboardingAfterAcceptedInvitation>
  >
> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("finish-accepted-invitation", {
      lang,
      invitationId,
    })
  return (
    await import("./studio-onboarding.action-service.server")
  ).finishStudioOnboardingAfterAcceptedInvitation(lang, invitationId)
}

export async function completeJoinOnboarding(
  lang: string,
  organizationId: string
): Promise<Awaited<ReturnType<typeof Legacy.completeJoinOnboarding>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("complete-join", { lang, organizationId })
  return (
    await import("./studio-onboarding.action-service.server")
  ).completeJoinOnboarding(lang, organizationId)
}
