import { completeStudioOnboardingPlanCheckout } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import {
  defineStudioAction,
  studioActionLocale,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(studioActionLocale, (input) =>
  completeStudioOnboardingPlanCheckout(input.lang)
)
