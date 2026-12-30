import { studioContinuePlanSchema } from "@studio/shared/actions/studio-action-schema"
import { continueStudioOnboardingPlan } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(studioContinuePlanSchema, (input) =>
  continueStudioOnboardingPlan(input.lang, input.planTier)
)
