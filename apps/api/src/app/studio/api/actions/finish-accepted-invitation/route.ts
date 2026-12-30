import { finishStudioOnboardingAfterAcceptedInvitation } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import {
  defineStudioAction,
  studioActionId,
  studioActionLocale,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionLocale.extend({ invitationId: studioActionId }).strict(),
  (input) =>
    finishStudioOnboardingAfterAcceptedInvitation(
      input.lang,
      input.invitationId
    )
)
