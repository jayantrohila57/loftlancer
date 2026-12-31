"use client"

import { ShellSectionSubnav } from "@features/shell"
import { useTranslations } from "next-intl"

export function StudioOnboardingJoinTabs({
  inviteJourney = false,
}: {
  readonly inviteJourney?: boolean
} = {}) {
  const t = useTranslations("ui")
  const tabs = inviteJourney
    ? [
        {
          href: "/onboarding/invite",
          label: t("organizationInviteMemberTitle"),
          value: "invite",
        },
        {
          href: "/onboarding/invite/pending",
          label: t("organizationPendingInvitationsTitle"),
          value: "pending",
        },
      ]
    : [
        {
          href: "/onboarding/join",
          label: t("organizationInvitations"),
          value: "invitations",
        },
        {
          href: "/onboarding/join/request",
          label: t("onboardingRequestAccessSearchLabel"),
          value: "request",
        },
        {
          href: "/onboarding/join/requests",
          label: t("onboardingRequestAccessHistory"),
          value: "requests",
        },
      ]

  return <ShellSectionSubnav tabs={tabs} wrapOnMobile />
}
