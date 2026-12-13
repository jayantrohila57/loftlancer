"use client"

import { OrgInvitationsScreen } from "@modules/org/account-screens"
import { useLocale } from "next-intl"
import { useRouter } from "@/shared/i18n/studio.i18n"
import { studioOrgPath } from "@/shared/org/studio-org.paths"
import { finishStudioOnboardingAfterAcceptedInvitation } from "./studio-onboarding.actions.server"

export function StudioOnboardingInvitations() {
  const router = useRouter()
  const locale = useLocale()
  return (
    <OrgInvitationsScreen
      paginated
      fillAvailableSpace
      returnToCurrentPage
      onAccepted={async (_data, invitationId) => {
        const { slug } = await finishStudioOnboardingAfterAcceptedInvitation(
          locale,
          invitationId
        )
        router.replace(studioOrgPath(slug))
      }}
    />
  )
}
