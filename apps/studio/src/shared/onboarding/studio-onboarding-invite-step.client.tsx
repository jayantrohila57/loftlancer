"use client"

import {
  OrgOrganizationInvitationsScreen,
  STUDIO_ONBOARDING_INVITE_FORM_ID,
} from "@modules/org"
import { useLocale } from "next-intl"
import { finishStudioOnboardingAfterInvite } from "@/shared/onboarding/studio-onboarding.actions.server"
import { StudioOnboardingJoinTabs } from "./studio-onboarding-join-tabs.client"

export function StudioOnboardingInviteStep({
  view = "invite",
}: {
  readonly view?: "invite" | "pending"
}) {
  const locale = useLocale()
  return (
    <OrgOrganizationInvitationsScreen
      formId={STUDIO_ONBOARDING_INVITE_FORM_ID}
      view={view}
      onInviteSent={async () => {
        await finishStudioOnboardingAfterInvite(locale)
      }}
    />
  )
}

export function StudioOnboardingInviteTabs() {
  return <StudioOnboardingJoinTabs inviteJourney />
}
