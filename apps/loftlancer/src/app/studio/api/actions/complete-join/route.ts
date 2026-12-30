import { studioCompleteJoinSchema } from "@studio/shared/actions/studio-action-schema"
import { completeJoinOnboarding } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(studioCompleteJoinSchema, (input) =>
  completeJoinOnboarding(input.lang, input.organizationId)
)
