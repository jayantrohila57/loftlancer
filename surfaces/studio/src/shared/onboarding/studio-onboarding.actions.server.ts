"use server"

import {
  studioAcceptedInvitationSchema,
  studioActionLocale,
  studioCompleteJoinSchema,
  studioContinuePlanSchema,
} from "@/shared/actions/studio-action-schema"
import * as Service from "./studio-onboarding.action-service.server"

export async function continueStudioOnboardingPlan(
  lang: string,
  planTier: "free" | "paid"
): Promise<Awaited<ReturnType<typeof Service.continueStudioOnboardingPlan>>> {
  const input = studioContinuePlanSchema.parse({ lang, planTier })
  return Service.continueStudioOnboardingPlan(input.lang, input.planTier)
}

export async function completeStudioOnboardingPlanCheckout(
  lang: string
): Promise<
  Awaited<ReturnType<typeof Service.completeStudioOnboardingPlanCheckout>>
> {
  const input = studioActionLocale.parse({ lang })
  return Service.completeStudioOnboardingPlanCheckout(input.lang)
}

export async function skipStudioOnboardingInviteStep(
  lang: string
): Promise<Awaited<ReturnType<typeof Service.skipStudioOnboardingInviteStep>>> {
  const input = studioActionLocale.parse({ lang })
  return Service.skipStudioOnboardingInviteStep(input.lang)
}

export async function finishStudioOnboardingAfterInvite(
  lang: string
): Promise<
  Awaited<ReturnType<typeof Service.finishStudioOnboardingAfterInvite>>
> {
  const input = studioActionLocale.parse({ lang })
  return Service.finishStudioOnboardingAfterInvite(input.lang)
}

export async function goToStudioOnboardingPlanStep(
  lang: string
): Promise<Awaited<ReturnType<typeof Service.goToStudioOnboardingPlanStep>>> {
  const input = studioActionLocale.parse({ lang })
  return Service.goToStudioOnboardingPlanStep(input.lang)
}

export async function syncStudioOnboardingAfterOrganizationCreate(
  lang: string
): Promise<
  Awaited<
    ReturnType<typeof Service.syncStudioOnboardingAfterOrganizationCreate>
  >
> {
  const input = studioActionLocale.parse({ lang })
  return Service.syncStudioOnboardingAfterOrganizationCreate(input.lang)
}

export async function finishStudioOnboardingAfterAcceptedInvitation(
  lang: string,
  invitationId: string
): Promise<
  Awaited<
    ReturnType<typeof Service.finishStudioOnboardingAfterAcceptedInvitation>
  >
> {
  const input = studioAcceptedInvitationSchema.parse({ lang, invitationId })
  return Service.finishStudioOnboardingAfterAcceptedInvitation(
    input.lang,
    input.invitationId
  )
}

export async function completeJoinOnboarding(
  lang: string,
  organizationId: string
): Promise<Awaited<ReturnType<typeof Service.completeJoinOnboarding>>> {
  const input = studioCompleteJoinSchema.parse({ lang, organizationId })
  return Service.completeJoinOnboarding(input.lang, input.organizationId)
}
