import { continueStudioOnboardingPlan } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import { z } from "zod"
import {
  defineStudioAction,
  studioActionLocale,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionLocale.extend({ planTier: z.enum(["free", "paid"]) }).strict(),
  (input) => continueStudioOnboardingPlan(input.lang, input.planTier)
)
