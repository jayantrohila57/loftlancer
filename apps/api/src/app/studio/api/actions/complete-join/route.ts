import { completeJoinOnboarding } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import {
  defineStudioAction,
  studioActionId,
  studioActionLocale,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionLocale.extend({ organizationId: studioActionId }).strict(),
  (input) => completeJoinOnboarding(input.lang, input.organizationId)
)
