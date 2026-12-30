import { studioAcceptedInvitationSchema } from "@studio/shared/actions/studio-action-schema"
import { finishStudioOnboardingAfterAcceptedInvitation } from "@studio/shared/onboarding/studio-onboarding.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioAcceptedInvitationSchema,
  (input) =>
    finishStudioOnboardingAfterAcceptedInvitation(
      input.lang,
      input.invitationId
    )
)
