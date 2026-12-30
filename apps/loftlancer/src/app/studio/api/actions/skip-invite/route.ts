import { studioActionLocale } from "@studio/shared/actions/studio-action-schema"
import { skipStudioOnboardingInviteStep } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(studioActionLocale, (input) =>
  skipStudioOnboardingInviteStep(input.lang)
)
