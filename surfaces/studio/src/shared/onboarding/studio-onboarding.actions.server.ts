"use server"

import { logger, withLoggedOperation } from "@packages/logger/server"
import { ORPCError } from "@packages/orpc/server"
import { unstable_rethrow } from "next/navigation"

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
) {
  return withLoggedOperation(
    "studio.onboarding.plan",
    { app: "studio", module: "onboarding", procedure: "continue-plan" },
    async (span) => {
      const input = studioContinuePlanSchema.safeParse({ lang, planTier })
      if (!input.success) {
        span.setAttribute("app.outcome", "denied")
        span.setAttribute("error.code", "invalid_request")
        logger.warn("onboarding.starter_setup.denied", {
          outcome: "denied",
          errorCode: "invalid_request",
        })
        return { ok: false as const, code: "invalid_request" as const }
      }
      try {
        const result = await Service.continueStudioOnboardingPlan(
          input.data.lang,
          input.data.planTier
        )
        span.setAttribute("app.outcome", "success")
        return { ok: true as const, next: result.next }
      } catch (error) {
        unstable_rethrow(error)
        const data = error instanceof ORPCError ? error.data : undefined
        const billingCode =
          data && typeof data === "object" && "code" in data
            ? data.code
            : undefined
        const code =
          billingCode === "onboarding.paid_disabled"
            ? ("paid_disabled" as const)
            : billingCode === "onboarding.starter_forbidden"
              ? ("starter_forbidden" as const)
              : ("starter_unavailable" as const)
        const denied = code !== "starter_unavailable"
        span.setAttribute("app.outcome", denied ? "denied" : "error")
        span.setAttribute("error.code", code)
        if (denied)
          logger.warn("onboarding.starter_setup.denied", {
            outcome: "denied",
            errorCode: code,
          })
        else
          logger.error("onboarding.starter_setup.failed", {
            outcome: "error",
            errorCode: code,
          })
        return { ok: false as const, code }
      }
    }
  )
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

export async function completeStudioOnboardingInviteForClient(lang: string) {
  const input = studioActionLocale.parse({ lang })
  return Service.completeStudioOnboardingInviteForClient(input.lang)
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
